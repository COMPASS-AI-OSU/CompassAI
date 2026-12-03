import type { AiLevel } from '@/lib/ai-levels';

/**
 * AI ideas for professors (see docs/ai-ideas.md). These shapes are saved as JSON in
 * course_ai_ideas.ideas and shown on /instructor/courses/[id]/ideas. Safe to use in the browser.
 */

export const IDEA_FOCUSES = ['brainstorming', 'research', 'feedback', 'practice', 'data', 'reflection'] as const;
export type IdeaFocus = (typeof IDEA_FOCUSES)[number];

export const IDEA_FOCUS_LABELS: Record<IdeaFocus, string> = {
  brainstorming: 'Brainstorming',
  research: 'Research',
  feedback: 'Feedback on drafts',
  practice: 'Practice and tutoring',
  data: 'Data or coding',
  reflection: 'Reflection',
};

export const IDEA_AMOUNTS = ['little', 'some', 'lot'] as const;
export type IdeaAmount = (typeof IDEA_AMOUNTS)[number];

export const IDEA_AMOUNT_LABELS: Record<IdeaAmount, string> = {
  little: 'A little',
  some: 'Some',
  lot: 'A lot',
};

/** What the professor asked for when regenerating one idea. */
export interface IdeaTweaks {
  amount: IdeaAmount | null;
  focus: IdeaFocus[];
  /** "Anything else?" in their own words, up to 500 characters. */
  note: string;
}

export const NO_TWEAKS: IdeaTweaks = { amount: null, focus: [], note: '' };
export const TWEAK_NOTE_MAX = 500;

/** One step of using AI: what the student does, what the AI does, and the thinking it asks for. */
export interface IdeaStep {
  student_does: string;
  ai_does: string;
  student_thinks: string;
}

export interface AssignmentIdea {
  assignment_id: string;
  assignment_title: string;
  verdict: 'add_ai' | 'keep_ai_free';
  /** One or two plain sentences on why. */
  why: string;
  /** For AI-free work: how students could use AI to study beforehand. */
  study_tip: string | null;
  steps: IdeaStep[];
  /** What stays the student's own work. */
  stays_human: string[];
  /** How students show their AI use (e.g. attach the chat and a short reflection). */
  show_ai_use: string | null;
  suggested_ai_level: AiLevel;
  /** Short comment students see in CompassAI next to the rule. */
  student_comment: string;
  /** A new, student-facing assignment description. */
  new_description: string;
  /** One or two sentences for this assignment in the syllabus. */
  syllabus_wording: string;
  tweaks: IdeaTweaks;
  /** When the professor last used this rule in CompassAI. */
  applied_at: string | null;
}

export interface NewAssignmentIdea {
  title: string;
  what_students_learn: string;
  steps: IdeaStep[];
  description: string;
  grading: string[];
  /** Where it fits in the term, e.g. "After the unit on market failure". */
  fits_where: string;
  suggested_ai_level: AiLevel;
  student_comment: string;
  syllabus_wording: string;
  tweaks: IdeaTweaks;
  /** Set once the professor adds it to their course. */
  added_assignment_id: string | null;
}

export interface CourseIdeas {
  assignments: AssignmentIdea[];
  new_assignment: NewAssignmentIdea | null;
  /** A new course-wide AI policy for the syllabus. */
  course_policy: string;
  /** False when there was no syllabus PDF and ideas came from titles only. */
  used_syllabus: boolean;
}
