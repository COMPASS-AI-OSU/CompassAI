'use server';

import { refresh } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AI_LEVELS } from '@/lib/ai-levels';
import { IDEAS_MODEL, IDEAS_PROMPT_VERSION } from '@/lib/ai-ideas';
import { loadIdeasContext, saveIdeas, UUID } from '@/lib/ai-ideas-store';

export interface IdeaActionState {
  error?: string;
  saved?: string;
}

const NOT_YOURS = 'You can only change your own courses.';

/** Roles table: only the course's own instructor edits its rules. The database checks again. */
async function requireInstructor() {
  const user = await getCurrentUser();
  if (!user) return { error: 'You’ve been signed out. Sign in again to save.' } as const;
  if (user.role !== 'instructor') return { error: 'Only instructors can change courses.' } as const;
  return { user } as const;
}

/**
 * "Use this rule in CompassAI": copies the idea's AI level and student comment onto the
 * assignment and marks it Needs review, so nothing reaches students until the instructor confirms.
 */
export async function applyIdeaRule(courseId: string, assignmentId: string): Promise<IdeaActionState> {
  const auth = await requireInstructor();
  if ('error' in auth) return { error: auth.error };
  if (!UUID.test(courseId) || !UUID.test(assignmentId)) return { error: NOT_YOURS };

  const supabase = await createClient();
  const ctx = await loadIdeasContext(supabase, auth.user.id, courseId);
  if (!ctx) return { error: NOT_YOURS };
  const idea = ctx.saved?.assignments.find((a) => a.assignment_id === assignmentId);
  if (!idea || !AI_LEVELS.includes(idea.suggested_ai_level)) {
    return { error: 'That idea isn’t there anymore. Refresh the page.' };
  }

  const { data, error } = await supabase
    .from('assignments')
    .update({
      ai_level: idea.suggested_ai_level,
      instructor_comment: idea.student_comment.slice(0, 1000) || null,
      status: 'needs_review',
      updated_at: new Date().toISOString(),
    })
    .eq('id', assignmentId)
    .eq('course_id', courseId)
    .select('id');
  if (error) return { error: 'We couldn’t update this assignment. Try again.' };
  if (!data?.length) return { error: NOT_YOURS };

  const now = new Date().toISOString();
  await saveIdeas(
    supabase,
    courseId,
    { ...ctx.saved!, assignments: ctx.saved!.assignments.map((a) => (a.assignment_id === assignmentId ? { ...a, applied_at: now } : a)) },
    { model: IDEAS_MODEL, promptVersion: IDEAS_PROMPT_VERSION, regenerated: true }
  );

  refresh();
  return { saved: 'Rule updated. Confirm it on the course page so students see it.' };
}

/** "Add to my course": adds the suggested new assignment as Needs review. */
export async function addIdeaAssignment(courseId: string): Promise<IdeaActionState> {
  const auth = await requireInstructor();
  if ('error' in auth) return { error: auth.error };
  if (!UUID.test(courseId)) return { error: NOT_YOURS };

  const supabase = await createClient();
  const ctx = await loadIdeasContext(supabase, auth.user.id, courseId);
  if (!ctx) return { error: NOT_YOURS };
  const idea = ctx.saved?.new_assignment;
  if (!idea) return { error: 'That idea isn’t there anymore. Refresh the page.' };
  if (idea.added_assignment_id && ctx.assignments.some((a) => a.id === idea.added_assignment_id)) {
    return { saved: 'It’s already in your course.' };
  }

  // The database only allows this on the instructor's own course.
  const { data, error } = await supabase
    .from('assignments')
    .insert({
      course_id: courseId,
      title: idea.title.slice(0, 200),
      ai_level: idea.suggested_ai_level,
      instructor_comment: idea.student_comment.slice(0, 1000) || null,
      position: ctx.assignments.length,
      status: 'needs_review',
    })
    .select('id')
    .single();
  if (error?.code === '42501') return { error: NOT_YOURS };
  if (error || !data) return { error: 'We couldn’t add this assignment. Try again.' };

  await saveIdeas(
    supabase,
    courseId,
    { ...ctx.saved!, new_assignment: { ...idea, added_assignment_id: data.id } },
    { model: IDEAS_MODEL, promptVersion: IDEAS_PROMPT_VERSION, regenerated: true }
  );

  refresh();
  return { saved: `Added “${idea.title}”. Set its due date and confirm it on the course page.` };
}
