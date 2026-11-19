import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import {
  generateCourseIdeas,
  IDEAS_MODEL,
  IDEAS_PROMPT_VERSION,
  IdeasError,
  regenerateAssignmentIdea,
  regenerateNewAssignment,
} from '@/lib/ai-ideas';
import { loadIdeasContext, loadSyllabus, saveIdeas, toIdeasInput, UUID } from '@/lib/ai-ideas-store';
import {
  IDEA_AMOUNTS,
  IDEA_FOCUSES,
  NO_TWEAKS,
  TWEAK_NOTE_MAX,
  type CourseIdeas,
  type IdeaAmount,
  type IdeaFocus,
  type IdeaTweaks,
} from '@/lib/ai-ideas-types';

// Reading a long syllabus and writing ideas for every assignment can take a minute or more.
export const maxDuration = 300;

const ERRORS: Record<IdeasError['kind'], { status: number; message: string }> = {
  unreadable: { status: 422, message: 'We couldn’t read your syllabus PDF. Upload it again on the course page, then try again.' },
  too_long: { status: 422, message: 'This course has more assignments than we can handle at once. Try again, or regenerate one assignment at a time.' },
  refused: { status: 422, message: 'We couldn’t make ideas for this course. Try again in a minute.' },
  api_error: { status: 502, message: 'Making ideas failed on our side. Your saved ideas weren’t changed. Try again in a minute.' },
};

/** Only the choices on the Tweak panel get through, and the note is capped. */
function readTweaks(value: unknown): IdeaTweaks {
  if (!value || typeof value !== 'object') return NO_TWEAKS;
  const v = value as Record<string, unknown>;
  const amount = IDEA_AMOUNTS.includes(v.amount as IdeaAmount) ? (v.amount as IdeaAmount) : null;
  const focus = Array.isArray(v.focus) ? [...new Set(v.focus.filter((f): f is IdeaFocus => IDEA_FOCUSES.includes(f)))] : [];
  const note = typeof v.note === 'string' ? v.note.replace(/\s+/g, ' ').trim().slice(0, TWEAK_NOTE_MAX) : '';
  return { amount, focus, note };
}

/**
 * Makes AI ideas for one of the instructor's own courses and saves them.
 * Body: { part: "all" } | { part: "assignment", assignmentId, tweaks } | { part: "new_assignment", tweaks }
 */
export async function POST(request: Request, ctx: RouteContext<'/api/courses/[id]/ideas'>) {
  // Roles table: edit rules / syllabus is "own only" for instructors.
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'Sign in again to get ideas.' }, { status: 401 });
  if (user.role !== 'instructor') return Response.json({ error: 'Only instructors can get AI ideas.' }, { status: 403 });

  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Something went wrong. Refresh the page and try again.' }, { status: 400 });
  }
  const part = body.part;
  if (part !== 'all' && part !== 'assignment' && part !== 'new_assignment') {
    return Response.json({ error: 'Something went wrong. Refresh the page and try again.' }, { status: 400 });
  }

  const supabase = await createClient();
  const context = await loadIdeasContext(supabase, user.id, id);
  if (!context) return Response.json({ error: 'You can only get ideas for your own courses.' }, { status: 403 });
  if (context.assignments.length === 0) {
    return Response.json({ error: 'Add your assignments first, then come back for ideas.' }, { status: 422 });
  }
  if (part !== 'all' && !context.saved) {
    return Response.json({ error: 'Make ideas for the whole course first.' }, { status: 409 });
  }

  const input = toIdeasInput(context, await loadSyllabus(supabase, context.course.syllabus_path));
  let ideas: CourseIdeas;
  try {
    if (part === 'all') {
      const fresh = await generateCourseIdeas(input);
      ideas = { assignments: fresh.assignments, new_assignment: fresh.new_assignment, course_policy: fresh.course_policy, used_syllabus: fresh.used_syllabus };
    } else if (part === 'assignment') {
      const assignmentId = typeof body.assignmentId === 'string' ? body.assignmentId : '';
      if (!UUID.test(assignmentId) || !context.assignments.some((a) => a.id === assignmentId)) {
        return Response.json({ error: 'That assignment isn’t in this course anymore. Refresh the page.' }, { status: 404 });
      }
      const idea = await regenerateAssignmentIdea(input, assignmentId, readTweaks(body.tweaks));
      const saved = context.saved!;
      const exists = saved.assignments.some((a) => a.assignment_id === assignmentId);
      const assignments = exists
        ? saved.assignments.map((a) => (a.assignment_id === assignmentId ? idea : a))
        : // New since the ideas were made: put it in course order.
          context.assignments.flatMap((a) =>
            a.id === assignmentId ? [idea] : saved.assignments.filter((i) => i.assignment_id === a.id)
          );
      ideas = { ...saved, assignments };
    } else {
      const saved = context.saved!;
      const next = await regenerateNewAssignment(input, readTweaks(body.tweaks), saved.new_assignment?.title ?? null);
      ideas = { ...saved, new_assignment: next };
    }
  } catch (error) {
    if (error instanceof IdeasError) {
      console.error('AI ideas failed:', error.kind, error.message);
      const { status, message } = ERRORS[error.kind];
      return Response.json({ error: message }, { status });
    }
    throw error;
  }

  const ok = await saveIdeas(supabase, context.course.id, ideas, {
    model: IDEAS_MODEL,
    promptVersion: IDEAS_PROMPT_VERSION,
    regenerated: part !== 'all',
  });
  if (!ok) return Response.json({ error: 'We made the ideas but couldn’t save them. Try again.' }, { status: 500 });
  return Response.json({ ideas });
}
