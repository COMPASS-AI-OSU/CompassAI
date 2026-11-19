import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { IdeasInput } from '@/lib/ai-ideas';
import type { CourseIdeas } from '@/lib/ai-ideas-types';
import { MAX_SYLLABUS_BYTES } from '@/lib/syllabus-import';

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface IdeasContext {
  course: {
    id: string;
    code: string | null;
    name: string | null;
    term: string | null;
    overall_policy: string | null;
    syllabus_path: string | null;
    status: string;
  };
  assignments: { id: string; title: string; due_text: string | null; points: number | null; ai_level: string | null; status: string }[];
  saved: CourseIdeas | null;
  generatedAt: string | null;
}

/**
 * The course, its assignments and saved ideas, for the signed-in instructor's own course only.
 * Returns null when the course isn't theirs (row-level security hides it too).
 */
export async function loadIdeasContext(supabase: Supabase, userId: string, courseId: string): Promise<IdeasContext | null> {
  if (!UUID.test(courseId)) return null;
  const [{ data: course }, { data: assignments }, { data: saved }] = await Promise.all([
    supabase
      .from('courses')
      .select('id, code, name, term, overall_policy, syllabus_path, status')
      .eq('id', courseId)
      .eq('owner_id', userId)
      .maybeSingle(),
    supabase
      .from('assignments')
      .select('id, title, due_text, points, ai_level, status')
      .eq('course_id', courseId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase.from('course_ai_ideas').select('ideas, generated_at').eq('course_id', courseId).maybeSingle(),
  ]);
  if (!course) return null;

  const rows = assignments ?? [];
  const ids = new Set(rows.map((a) => a.id));
  const ideas = (saved?.ideas ?? null) as CourseIdeas | null;
  return {
    course,
    assignments: rows,
    // Assignments deleted since the ideas were made drop out; titles follow any renames.
    saved: ideas
      ? {
          ...ideas,
          assignments: ideas.assignments
            .filter((i) => ids.has(i.assignment_id))
            .map((i) => ({ ...i, assignment_title: rows.find((a) => a.id === i.assignment_id)?.title ?? i.assignment_title })),
        }
      : null,
    generatedAt: saved?.generated_at ?? null,
  };
}

/** The syllabus PDF from storage, or null if there isn't a usable one. */
export async function loadSyllabus(supabase: Supabase, path: string | null): Promise<Uint8Array | null> {
  if (!path) return null;
  const { data: file } = await supabase.storage.from('syllabi').download(path);
  if (!file || file.size > MAX_SYLLABUS_BYTES) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-' ? bytes : null;
}

export function toIdeasInput(ctx: IdeasContext, pdf: Uint8Array | null): IdeasInput {
  return {
    course: { code: ctx.course.code, name: ctx.course.name, term: ctx.course.term, overall_policy: ctx.course.overall_policy },
    assignments: ctx.assignments.map((a) => ({ id: a.id, title: a.title, due_text: a.due_text, points: a.points, ai_level: a.ai_level })),
    pdf,
  };
}

/** Saves the course's ideas (one row per course). */
export async function saveIdeas(
  supabase: Supabase,
  courseId: string,
  ideas: CourseIdeas,
  meta: { model: string; promptVersion: string; regenerated: boolean }
): Promise<boolean> {
  const now = new Date().toISOString();
  const { error } = await supabase.from('course_ai_ideas').upsert(
    {
      course_id: courseId,
      ideas,
      model: meta.model,
      prompt_version: meta.promptVersion,
      updated_at: now,
      ...(meta.regenerated ? {} : { generated_at: now }),
    },
    { onConflict: 'course_id' }
  );
  if (error) console.error('Couldn’t save AI ideas:', error.message);
  return !error;
}
