import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle, ArrowLeft, CheckCircle2, ExternalLink, FileText, Wand2 } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { InstructorHeader, NotAllowed, PageLoading } from '@/components/instructor/InstructorChrome';
import { CourseDetailsForm } from '@/components/instructor/CourseDetailsForm';
import { AssignmentCard, type AssignmentRow } from '@/components/instructor/AssignmentCard';
import { AddAssignmentForm } from '@/components/instructor/AddAssignmentForm';
import { FormAlert } from '@/components/auth/fields';
import { PublishPanel } from '@/components/instructor/PublishPanel';
import { CourseCodePanel } from '@/components/instructor/CourseCodePanel';
import { SyllabusUpload } from '@/components/instructor/SyllabusUpload';
import { DeleteCoursePanel } from '@/components/instructor/DeleteCoursePanel';
import { checkPublishable } from '@/lib/publish';

export const metadata: Metadata = { title: 'Review course · CompassAI' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function CourseReviewPage(props: PageProps<'/instructor/courses/[id]'>) {
  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 font-sans antialiased">
      <Suspense fallback={<PageLoading label="Loading your course…" />}>
        <CourseReview {...props} />
      </Suspense>
    </div>
  );
}

async function CourseReview({ params, searchParams }: PageProps<'/instructor/courses/[id]'>) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=/instructor/courses/${encodeURIComponent(id)}`);
  if (user.role !== 'instructor') return <NotAllowed email={user.email} reason="student" />;
  if (!UUID.test(id)) {
    return (
      <>
        <InstructorHeader email={user.email} firstName={user.firstName} />
        <NotAllowed email={user.email} reason="missing" />
      </>
    );
  }

  const supabase = await createClient();
  const { data: course } = await supabase
    .from('courses')
    .select('id, owner_id, code, name, term, professor, office_hours, overall_policy, status, syllabus_path, imported_at')
    .eq('id', id)
    .maybeSingle();

  // Another instructor's published course is readable, but never editable here.
  if (!course || course.owner_id !== user.id) {
    return (
      <>
        <InstructorHeader email={user.email} firstName={user.firstName} />
        <NotAllowed email={user.email} reason={course ? 'not-yours' : 'missing'} />
      </>
    );
  }

  const { data: assignments, error } = await supabase
    .from('assignments')
    .select('id, title, due_at, due_text, points, ai_level, instructor_comment, syllabus_quote, status')
    .eq('course_id', course.id)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });

  // Only this instructor can read their course's code (row-level security on course_codes).
  const { data: codeRow } = await supabase.from('course_codes').select('code').eq('course_id', course.id).maybeSingle();

  // A short-lived private link to the course's syllabus PDF (#7). Storage rules only let the owner read it.
  const { data: signed } = course.syllabus_path
    ? await supabase.storage.from('syllabi').createSignedUrl(course.syllabus_path, 60 * 30)
    : { data: null };
  const syllabusUrl = signed?.signedUrl ?? null;

  const rows = (assignments ?? []) as AssignmentRow[];
  const confirmed = rows.filter((a) => a.status === 'confirmed').length;
  const publish = checkPublishable({ ...course, assignments: rows });
  const imported = (await searchParams).imported;

  return (
    <>
      <InstructorHeader email={user.email} firstName={user.firstName} />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Link
          href="/instructor"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral-800 hover:text-[#BA0C2F] rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to your courses
        </Link>

        <div className="space-y-1">
          <h1 className="text-3xl font-semibold font-serif text-neutral-950">
            {course.code ?? 'New course'}
            {course.name ? `: ${course.name}` : ''}
          </h1>
          <p className="text-sm text-neutral-700">
            {course.term ?? 'Term needed'} · {course.status === 'published' ? 'Published · students can see this' : 'Draft · only you can see this'}
          </p>
        </div>

        {typeof imported === 'string' && (
          <FormAlert tone="success">
            We read your syllabus and found {imported === '1' ? '1 assignment' : `${imported} assignments`}. Check each one
            below. Nothing is visible to students until you confirm every assignment and publish.
          </FormAlert>
        )}

        <PublishPanel
          courseId={course.id}
          status={course.status === 'published' ? 'published' : 'draft'}
          problems={error ? ['We couldn’t load the assignments. Refresh the page.'] : publish.problems}
        />

        <CourseDetailsForm course={course} />

        <CourseCodePanel courseId={course.id} code={codeRow?.code ?? null} published={course.status === 'published'} />

        <section aria-labelledby="syllabus-heading" className="bg-white border border-neutral-300 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 id="syllabus-heading" className="text-lg font-bold text-neutral-950 flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#BA0C2F]" aria-hidden="true" /> Syllabus
            </h2>
            {syllabusUrl ? (
              <p className="text-sm text-neutral-700">
                <a
                  href={syllabusUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-neutral-900 underline underline-offset-4 hover:text-[#BA0C2F] rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
                >
                  View the syllabus PDF <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                {course.imported_at && (
                  <span className="text-neutral-600">
                    {' '}
                    · uploaded{' '}
                    {new Date(course.imported_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' })}
                  </span>
                )}
              </p>
            ) : (
              <p className="text-sm text-neutral-700">No syllabus PDF yet. Upload one to fill in assignments you haven’t added.</p>
            )}
          </div>
          <SyllabusUpload userId={user.id} courseId={course.id} />
        </section>

        <section aria-labelledby="assignments-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="assignments-heading" className="text-xl font-bold text-neutral-950">
                Assignments
              </h2>
              {rows.length > 0 && (
                // Ideas for using AI in each assignment, plus a new AI assignment and syllabus wording.
                <Link
                  href={`/instructor/courses/${course.id}/ideas`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-ink text-paper hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-2"
                >
                  <Wand2 className="w-3.5 h-3.5" aria-hidden="true" /> Get AI ideas
                </Link>
              )}
            </div>
            {rows.length > 0 && (
              <p
                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                  confirmed === rows.length ? 'text-emerald-800' : 'text-neutral-900'
                }`}
                aria-live="polite"
              >
                {confirmed === rows.length ? (
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                )}
                {confirmed} of {rows.length} confirmed
              </p>
            )}
          </div>

          {error && <FormAlert tone="error">We couldn’t load the assignments. Refresh the page to try again.</FormAlert>}

          {!error && rows.length === 0 && (
            <div className="bg-white border-2 border-dashed border-neutral-400 rounded-2xl p-6 text-sm text-neutral-800">
              No assignments yet. Your syllabus didn’t list any we could find, so add your first one below.
            </div>
          )}

          {rows.map((a, i) => (
            <AssignmentCard key={a.id} assignment={a} index={i} />
          ))}
        </section>

        <AddAssignmentForm courseId={course.id} />

        <DeleteCoursePanel
          courseId={course.id}
          code={course.code}
          published={course.status === 'published'}
          assignmentCount={rows.length}
        />
      </main>
    </>
  );
}
