import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { loadIdeasContext, UUID } from '@/lib/ai-ideas-store';
import { InstructorHeader, NotAllowed, PageLoading } from '@/components/instructor/InstructorChrome';
import { IdeasWorkspace } from '@/components/instructor/ideas/IdeasWorkspace';

export const metadata: Metadata = { title: 'AI ideas · CompassAI' };

export default function IdeasPage(props: PageProps<'/instructor/courses/[id]/ideas'>) {
  return (
    <div className="paper min-h-screen bg-neutral-100 text-neutral-900 font-sans antialiased">
      <Suspense fallback={<PageLoading label="Loading your ideas…" />}>
        <Ideas {...props} />
      </Suspense>
    </div>
  );
}

async function Ideas({ params, searchParams }: PageProps<'/instructor/courses/[id]/ideas'>) {
  const { id } = await params;
  const { tab } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=/instructor/courses/${encodeURIComponent(id)}/ideas`);
  if (user.role !== 'instructor') return <NotAllowed email={user.email} reason="student" />;

  // Roles table: only the course's own instructor (row-level security limits this too).
  const supabase = await createClient();
  const ctx = UUID.test(id) ? await loadIdeasContext(supabase, user.id, id) : null;
  if (!ctx) {
    return (
      <>
        <InstructorHeader email={user.email} firstName={user.firstName} />
        <NotAllowed email={user.email} reason="missing" />
      </>
    );
  }

  const { course } = ctx;
  return (
    <>
      <InstructorHeader email={user.email} firstName={user.firstName} />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Link
          href={`/instructor/courses/${course.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral-800 hover:text-[#BA0C2F] rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to {course.code ?? 'your course'}
        </Link>

        <div className="space-y-1">
          <p className="font-hand text-xl text-[#BA0C2F] -rotate-1 origin-left">ideas for your course</p>
          <h1 className="text-3xl sm:text-4xl font-semibold font-serif tracking-tight text-neutral-950">
            Using AI in {course.code ?? 'your course'}
          </h1>
          <p className="text-sm text-neutral-700 max-w-2xl">
            Suggestions based on your syllabus for where AI can help students learn, explained step by step. You choose what
            to use, and nothing changes for students until you confirm it.
          </p>
        </div>

        <IdeasWorkspace
          courseId={course.id}
          courseCode={course.code}
          courseName={course.name}
          published={course.status === 'published'}
          hasSyllabus={Boolean(course.syllabus_path)}
          assignmentCount={ctx.assignments.length}
          initialIdeas={ctx.saved}
          generatedAt={ctx.generatedAt}
          initialTab={tab === 'rules' ? 'rules' : 'ideas'}
        />
      </main>
    </>
  );
}
