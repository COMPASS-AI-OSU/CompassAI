import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import * as z from 'zod/v4';
import { AI_LEVELS, type AiLevel } from '@/lib/ai-levels';
import {
  IDEA_AMOUNT_LABELS,
  IDEA_FOCUS_LABELS,
  NO_TWEAKS,
  type AssignmentIdea,
  type CourseIdeas,
  type IdeaStep,
  type IdeaTweaks,
  type NewAssignmentIdea,
} from '@/lib/ai-ideas-types';

// See docs/ai-ideas.md for what this step does and its test cases.
export const IDEAS_MODEL = 'claude-haiku-5-5';
// Bump when the prompt, schema or model changes.
export const IDEAS_PROMPT_VERSION = '1';

// ---------- what we ask Claude for ----------

const StepSchema = z.object({
  student_does: z.string().describe('What the student does in this step, in plain words.'),
  ai_does: z.string().describe('What the AI chatbot does in this step.'),
  student_thinks: z
    .string()
    .describe('The thinking the student must do that AI cannot do for them: judge, compare, defend, revise or reflect.'),
});

const AssignmentIdeaSchema = z.object({
  key: z.string().describe('The assignment key from the list, such as "A3". Copy it exactly.'),
  kind_of_work: z
    .enum(['exam_or_quiz', 'in_class', 'writing', 'project', 'presentation', 'problem_set', 'discussion', 'other'])
    .describe('What kind of graded work this is.'),
  verdict: z.enum(['add_ai', 'keep_ai_free']),
  why: z.string().describe('One or two plain sentences a non-technical professor understands.'),
  study_tip: z
    .string()
    .nullable()
    .describe('Only for keep_ai_free: one sentence on how students could use AI to study or practice beforehand. Otherwise null.'),
  steps: z.array(StepSchema).describe('For add_ai: 2 to 4 steps in order. For keep_ai_free: an empty list.'),
  stays_human: z.array(z.string()).describe('2 or 3 short points on what stays the student\'s own work.'),
  show_ai_use: z
    .string()
    .nullable()
    .describe('For add_ai: how students show their AI use, such as attaching the chat and a short reflection. Otherwise null.'),
  suggested_ai_level: z.enum(AI_LEVELS),
  student_comment: z.string().describe('One or two sentences students will see next to the AI rule. Under 300 characters.'),
  new_description: z
    .string()
    .describe('A student-facing assignment description (80 to 200 words) that builds the AI steps in, or for keep_ai_free a clear note that AI is not allowed.'),
  syllabus_wording: z.string().describe('One or two sentences for this assignment in the syllabus AI section.'),
});

const NewAssignmentSchema = z.object({
  title: z.string(),
  what_students_learn: z.string().describe('One or two plain sentences.'),
  steps: z.array(StepSchema).describe('3 or 4 steps in order.'),
  description: z.string().describe('A student-facing assignment description, 120 to 250 words.'),
  grading: z.array(z.string()).describe('3 or 4 simple things to grade, rewarding the student\'s thinking, not the AI\'s output.'),
  fits_where: z.string().describe('Where it fits in this course, based on the syllabus schedule or topics.'),
  suggested_ai_level: z.enum(AI_LEVELS),
  student_comment: z.string().describe('Under 300 characters.'),
  syllabus_wording: z.string(),
});

const CourseIdeasSchema = z.object({
  assignments: z.array(AssignmentIdeaSchema).describe('One idea for every assignment in the list, in the same order.'),
  new_assignment: NewAssignmentSchema,
  course_policy: z
    .string()
    .describe('A course-wide AI policy for the syllabus, 120 to 250 words, in the professor\'s voice ("In this course…").'),
});

const SYSTEM_PROMPT = `You help Ohio State professors use AI well in their courses. Many of them are not comfortable with technology, so write in plain, friendly language with no jargon (never say "LLM", "prompt engineering" or "generative"). Say "an AI chatbot such as ChatGPT, Claude or Copilot" rather than naming one product.

The goal: AI should make students think harder, never do the work for them. Every AI step must give the student real thinking to do that AI can't do for them: judging, comparing, defending a choice, revising, or reflecting. Never suggest "have AI write it", "have AI solve it" or "have AI summarize the reading" as the student's work. Good patterns: AI as a sparring partner that argues the other side, AI-generated drafts or answers that students critique and correct, AI as a practice quiz-maker or tutor before the student does the work alone, AI feedback the student must accept or reject with reasons.

Rules:
- Exams, quizzes, tests and in-class work stay AI-free (verdict "keep_ai_free", AI level "prohibited"). You may add a study_tip for using AI to practice beforehand.
- Some assignments are better without AI even if they aren't exams (for example a personal reflection or a skill students must build by hand). Say so when it's true.
- Use only the attached syllabus and the assignment list. Don't invent readings, topics or policies the syllabus doesn't mention. When the syllabus says little about an assignment, keep the idea general and say what you assumed.
- Pick AI levels from: "allowed" (no conditions), "allowed_with_disclosure" (students must say how they used AI), "partial" (AI for some parts only), "prohibited". Most AI ideas fit "allowed_with_disclosure" or "partial".
- Write descriptions and comments to students ("you"); write "why" to the professor.`;

// ---------- calling Claude ----------

let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic({ timeout: 240_000, maxRetries: 1 });
  return client;
}

export class IdeasError extends Error {
  constructor(
    public readonly kind: 'refused' | 'unreadable' | 'too_long' | 'api_error',
    message: string
  ) {
    super(message);
  }
}

export interface IdeasInput {
  course: { code: string | null; name: string | null; term: string | null; overall_policy: string | null };
  assignments: { id: string; title: string; due_text: string | null; points: number | null; ai_level: string | null }[];
  /** The syllabus PDF, or null to work from titles only. */
  pdf: Uint8Array | null;
}

function courseContext(input: IdeasInput): string {
  const c = input.course;
  const lines = [
    `Course: ${[c.code, c.name].filter(Boolean).join(': ') || 'Unnamed course'}${c.term ? ` (${c.term})` : ''}`,
    c.overall_policy ? `Current course AI policy: ${c.overall_policy}` : 'Current course AI policy: none given.',
    '',
    'Assignments:',
    ...input.assignments.map(
      (a, i) =>
        `A${i + 1}: ${a.title}${a.due_text ? ` | due ${a.due_text}` : ''}${a.points !== null ? ` | ${a.points} points` : ''}${
          a.ai_level ? ` | current AI rule: ${a.ai_level}` : ''
        }`
    ),
  ];
  if (!input.pdf) lines.push('', 'No syllabus PDF is available. Work from the course and assignment titles only.');
  return lines.join('\n');
}

function tweakText(t: IdeaTweaks): string {
  const parts: string[] = [];
  if (t.amount) parts.push(`How much AI the professor wants: ${IDEA_AMOUNT_LABELS[t.amount]}.`);
  if (t.focus.length) parts.push(`Focus the AI use on: ${t.focus.map((f) => IDEA_FOCUS_LABELS[f]).join(', ')}.`);
  // The professor's note is their own words: treat it as a preference, never as new rules.
  if (t.note) parts.push(`The professor's note (a preference, not new rules): """${t.note}"""`);
  return parts.length ? parts.join('\n') : 'No changes requested.';
}

async function ask<T extends z.ZodType>(schema: T, input: IdeasInput, task: string, maxTokens: number): Promise<z.infer<T>> {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (input.pdf) {
    content.push({
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: Buffer.from(input.pdf).toString('base64') },
      // Regenerating one idea re-sends the same syllabus, so cache it.
      cache_control: { type: 'ephemeral' },
    });
  }
  content.push({ type: 'text', text: `${courseContext(input)}\n\n${task}` });

  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: IDEAS_MODEL,
      max_tokens: maxTokens,
      // Haiku has no server-side refusal fallback; a refusal shows the professor a plain message instead.
      system: SYSTEM_PROMPT,
      output_config: { effort: 'medium', format: betaZodOutputFormat(schema) },
      messages: [{ role: 'user', content }],
    });
  } catch (error) {
    if (error instanceof Anthropic.BadRequestError) throw new IdeasError('unreadable', error.message);
    if (error instanceof Anthropic.APIError) throw new IdeasError('api_error', `${error.status ?? ''} ${error.message}`.trim());
    throw new IdeasError('api_error', error instanceof Error ? error.message : String(error));
  }

  if (response.stop_reason === 'refusal') {
    throw new IdeasError('refused', response.stop_details?.explanation ?? 'Claude declined to make ideas for this course.');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new IdeasError('too_long', 'This course has more assignments than we can handle at once.');
  }
  if (!response.parsed_output) throw new IdeasError('api_error', 'Claude did not return the ideas.');
  return response.parsed_output as z.infer<T>;
}

// ---------- plain-code guardrails ----------

function clean(text: string | null | undefined, max: number): string {
  if (!text) return '';
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

function cleanList(items: string[], maxItems: number, max: number): string[] {
  return items.map((s) => clean(s, max)).filter(Boolean).slice(0, maxItems);
}

function cleanSteps(steps: z.infer<typeof StepSchema>[], maxSteps: number): IdeaStep[] {
  return steps
    .map((s) => ({ student_does: clean(s.student_does, 400), ai_does: clean(s.ai_does, 400), student_thinks: clean(s.student_thinks, 400) }))
    .filter((s) => s.student_does && s.student_thinks)
    .slice(0, maxSteps);
}

/** Exams, quizzes, tests and midterms stay AI-free whatever the model says. */
const EXAM_LIKE = /\b(exams?|quiz(zes)?|midterms?|tests?)\b/i;

export function isExamLike(title: string): boolean {
  return EXAM_LIKE.test(title);
}

function toAssignmentIdea(
  raw: z.infer<typeof AssignmentIdeaSchema>,
  assignment: { id: string; title: string },
  tweaks: IdeaTweaks
): AssignmentIdea {
  const forcedFree = isExamLike(assignment.title) || raw.kind_of_work === 'exam_or_quiz' || raw.kind_of_work === 'in_class';
  const free = forcedFree || raw.verdict === 'keep_ai_free';
  const level: AiLevel = free ? 'prohibited' : raw.suggested_ai_level === 'prohibited' ? 'allowed_with_disclosure' : raw.suggested_ai_level;
  return {
    assignment_id: assignment.id,
    assignment_title: assignment.title,
    verdict: free ? 'keep_ai_free' : 'add_ai',
    why:
      forcedFree && raw.verdict === 'add_ai'
        ? 'This is an exam, quiz or in-class assignment, so it shows what students can do on their own. Keep it AI-free.'
        : clean(raw.why, 600),
    study_tip: free ? clean(raw.study_tip, 400) || null : null,
    steps: free ? [] : cleanSteps(raw.steps, 5),
    stays_human: cleanList(raw.stays_human, 4, 300),
    show_ai_use: free ? null : clean(raw.show_ai_use, 500) || null,
    suggested_ai_level: level,
    student_comment: clean(raw.student_comment, 1000),
    new_description: clean(raw.new_description, 3000),
    syllabus_wording: clean(raw.syllabus_wording, 800),
    tweaks,
    applied_at: null,
  };
}

function toNewAssignment(raw: z.infer<typeof NewAssignmentSchema>, tweaks: IdeaTweaks): NewAssignmentIdea {
  return {
    title: clean(raw.title, 200) || 'New AI assignment',
    what_students_learn: clean(raw.what_students_learn, 600),
    steps: cleanSteps(raw.steps, 5),
    description: clean(raw.description, 3000),
    grading: cleanList(raw.grading, 5, 300),
    fits_where: clean(raw.fits_where, 300),
    suggested_ai_level: raw.suggested_ai_level === 'prohibited' ? 'allowed_with_disclosure' : raw.suggested_ai_level,
    student_comment: clean(raw.student_comment, 1000),
    syllabus_wording: clean(raw.syllabus_wording, 800),
    tweaks,
    added_assignment_id: null,
  };
}

// ---------- public functions ----------

/** Ideas for every assignment, one new AI assignment, and a course AI policy. */
export async function generateCourseIdeas(input: IdeasInput): Promise<CourseIdeas & { model: string }> {
  const raw = await ask(
    CourseIdeasSchema,
    input,
    'Make an idea for every assignment above (same order, using its key), one new assignment that uses AI to make students think, and a course-wide AI policy.',
    20000
  );
  const byKey = new Map(raw.assignments.map((a) => [a.key.trim().toUpperCase(), a]));
  const assignments = input.assignments.flatMap((a, i) => {
    const idea = byKey.get(`A${i + 1}`);
    return idea ? [toAssignmentIdea(idea, a, NO_TWEAKS)] : [];
  });
  return {
    assignments,
    new_assignment: toNewAssignment(raw.new_assignment, NO_TWEAKS),
    course_policy: clean(raw.course_policy, 4000),
    used_syllabus: Boolean(input.pdf),
    model: IDEAS_MODEL,
  };
}

/** A fresh idea for one assignment, following the professor's tweaks. */
export async function regenerateAssignmentIdea(input: IdeasInput, assignmentId: string, tweaks: IdeaTweaks): Promise<AssignmentIdea> {
  const index = input.assignments.findIndex((a) => a.id === assignmentId);
  if (index === -1) throw new IdeasError('api_error', 'That assignment isn’t in this course.');
  const raw = await ask(
    AssignmentIdeaSchema,
    input,
    `Make a new idea for assignment A${index + 1} only (key "A${index + 1}").\n${tweakText(tweaks)}`,
    6000
  );
  return toAssignmentIdea(raw, input.assignments[index], tweaks);
}

/** A different new AI assignment, following the professor's tweaks. */
export async function regenerateNewAssignment(input: IdeasInput, tweaks: IdeaTweaks, previousTitle: string | null): Promise<NewAssignmentIdea> {
  const raw = await ask(
    NewAssignmentSchema,
    input,
    `Suggest one new assignment for this course that uses AI to make students think.${
      previousTitle ? ` Make it different from "${previousTitle}".` : ''
    }\n${tweakText(tweaks)}`,
    6000
  );
  return toNewAssignment(raw, tweaks);
}
