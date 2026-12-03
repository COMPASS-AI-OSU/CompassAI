import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle, BookOpen, CheckCircle2, ChevronRight, FileUp, PlusCircle, SlidersHorizontal, Wand2 } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { FormAlert } from '@/components/auth/fields';
import { createClient } from '@/lib/supabase/server';
import {
  InstructorHeader,
  NotAllowed,
  PageLoading,
  primaryButton,
  secondaryButton,
} from '@/components/instructor/InstructorChrome';

export const metadata: Metadata = { title: 'Instructor dashboard · CompassAI' };

/** The two jobs on the dashboard. "ideas" is the default. */
type View = 'ideas' | 'rules';

const VIEWS: { id: View; label: string; hint: string; icon: typeof Wand2 }[] = [
  {
    id: 'ideas',
    label: 'Generate AI ideas for your courses',
    hint: 'Pick a course to get ideas for using AI in each assignment.',
    icon: Wand2,
  },
  {
    id: 'rules',
    label: 'Set AI parameters for your courses',
    hint: 'Pick a course to set its AI rules, assignments and syllabus.',
    icon: SlidersHorizontal,
  },
];

export default function InstructorPage(props: PageProps<'/instructor'>) {
  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 font-sans antialiased">
      <Suspense fallback={<PageLoading label="Loading your dashboard…" />}>
        <InstructorContent {...props} />
      </Suspense>
    </div>
  );
}

async function InstructorContent({ searchParams }: PageProps<'/instructor'>) {
  const query = await searchParams;
  const view: View = query.view === 'rules' ? 'rules' : 'ideas';
  // Set by deleteCourse after it redirects here.
  const deleted = query.deleted === '1';
  const current = VIEWS.find((v) => v.id === view)!;
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in?next=/instructor');
  if (user.role !== 'instructor') return <NotAllowed email={user.email} reason="student" />;

  // Only this instructor's own courses (the database also limits drafts to their owner).
  const supabase = await createClient();
  const { data: courses, error } = await supabase
    .from('courses')
    .select('id, code, name, term, status, created_at, assignments(status), course_ai_ideas(generated_at)')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <>
      <InstructorHeader email={user.email} firstName={user.firstName} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold font-serif text-neutral-950">Your courses</h1>
            <p className="text-sm text-neutral-700 mt-1">Only you can see and change the courses you create.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/" className={secondaryButton}>
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              See the student view
            </Link>
            <Link href="/instructor/courses/new" className={primaryButton}>
              <FileUp className="w-4 h-4" aria-hidden="true" />
              Add a course
            </Link>
          </div>
        </div>

        {deleted && <FormAlert tone="success">Your course was deleted.</FormAlert>}

        <nav aria-label="What do you want to do?" className="space-y-2">
          <div className="grid sm:grid-cols-2 gap-2 p-1.5 bg-white border border-neutral-300 rounded-2xl">
            {VIEWS.map((v) => {
              const active = v.id === view;
              const Icon = v.icon;
              return (
                <Link
                  key={v.id}
                  href={v.id === 'ideas' ? '/instructor' : '/instructor?view=rules'}
                  aria-current={active ? 'page' : undefined}
                  scroll={false}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] ${
                    active ? 'bg-[#BA0C2F] text-white' : 'text-neutral-800 hover:bg-neutral-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {v.label}
                </Link>
              );
            })}
          </div>
          <p className="text-sm text-neutral-700 px-1">{current.hint}</p>
        </nav>

        {error ? (
          <div role="alert" className="bg-white border-l-4 border-[#BA0C2F] rounded-xl p-4 text-sm text-neutral-900 flex gap-2">
            <AlertCircle className="w-4 h-4 text-[#BA0C2F] shrink-0 mt-0.5" aria-hidden="true" />
            We couldn’t load your courses. Refresh the page to try again.
          </div>
        ) : !courses?.length ? (
          <section
            aria-labelledby="empty-heading"
            className="bg-white border-2 border-dashed border-neutral-400 rounded-2xl p-8 text-center space-y-3"
          >
            <PlusCircle className="w-10 h-10 text-[#BA0C2F] mx-auto" aria-hidden="true" />
            <h2 id="empty-heading" className="text-lg font-bold text-neutral-950">
              No courses yet
            </h2>
            <p className="text-sm text-neutral-700 max-w-md mx-auto">
              Upload your syllabus PDF and CompassAI fills in your course and every assignment for you to check.
            </p>
            <Link href="/instructor/courses/new" className={primaryButton}>
              Add your first course
            </Link>
          </section>
        ) : (
          <ul className="space-y-3">
            {courses.map((c) => {
              const total = c.assignments?.length ?? 0;
              const confirmed = c.assignments?.filter((a) => a.status === 'confirmed').length ?? 0;
              const allDone = total > 0 && confirmed === total;
              const saved = Array.isArray(c.course_ai_ideas) ? c.course_ai_ideas[0] : c.course_ai_ideas;
              // In the ideas view a course with no assignments goes to its course page, since there's nothing to suggest yet.
              const href =
                view === 'ideas' && total > 0 ? `/instructor/courses/${c.id}/ideas` : `/instructor/courses/${c.id}`;
              return (
                <li key={c.id}>
                  <Link
                    href={href}
                    className="flex items-center justify-between gap-4 bg-white border border-neutral-300 hover:border-[#BA0C2F] rounded-2xl p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-neutral-950">{c.code ?? 'Course code needed'}</span>
                        <span className="text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded border border-neutral-400 text-neutral-800">
                          {c.status === 'published' ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <div className="text-sm text-neutral-700 truncate">
                        {c.name ?? 'Course name needed'} · {c.term ?? 'Term needed'}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-800">
                        {view === 'ideas' ? (
                          total === 0 ? (
                            <>
                              <AlertCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                              Add assignments first
                            </>
                          ) : saved?.generated_at ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                              Ideas made{' '}
                              {new Date(saved.generated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </>
                          ) : (
                            <>
                              <Wand2 className="w-3.5 h-3.5 text-[#BA0C2F]" aria-hidden="true" />
                              No ideas yet
                            </>
                          )
                        ) : (
                          <>
                            {allDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                            )}
                            {total === 0 ? 'No assignments yet' : `${confirmed} of ${total} assignments confirmed`}
                          </>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-neutral-500 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
