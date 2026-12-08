'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { applyIdeaRule } from '@/app/instructor/courses/ideas-actions';
import { FormAlert } from '@/components/auth/fields';
import type { AssignmentIdea } from '@/lib/ai-ideas-types';
import { LevelChip } from './bits';

/**
 * The "Suggested rules" tab: the AI rule we'd suggest for each assignment, and a button to use it in
 * CompassAI. Using one only marks the assignment "Needs review"; students see nothing until the
 * professor confirms it on the course page.
 */
export function SuggestedRules({
  ideas,
  courseId,
  published,
  usedSyllabus,
  onApplied,
}: {
  ideas: AssignmentIdea[];
  courseId: string;
  published: boolean;
  usedSyllabus: boolean;
  onApplied: (assignmentId: string, at: string) => void;
}) {
  return (
    <section aria-labelledby="rules-heading" className="space-y-4">
      <div className="space-y-1">
        <h2 id="rules-heading" className="text-2xl font-semibold font-serif text-neutral-950">
          Suggested rules for CompassAI
        </h2>
        <p className="text-sm text-neutral-700 max-w-2xl">
          {usedSyllabus ? 'Based on your syllabus' : 'Based on your assignment titles'}, here’s the AI rule we’d suggest for each
          assignment. Using one marks that assignment “Needs review”. Students don’t see the change until you confirm it on the
          course page.
          {published && ' Until then, students won’t see that assignment’s rule at all.'}
        </p>
      </div>
      <ol className="space-y-3">
        {ideas.map((idea, i) => (
          <RuleRow key={idea.assignment_id} idea={idea} index={i} courseId={courseId} onApplied={onApplied} />
        ))}
      </ol>
      <p className="text-sm text-neutral-700">
        <Link
          href={`/instructor/courses/${courseId}`}
          className="font-bold underline underline-offset-4 hover:text-[#BA0C2F] rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
        >
          Go to the course page
        </Link>{' '}
        to confirm rules or write your own.
      </p>
    </section>
  );
}

function RuleRow({
  idea,
  index,
  courseId,
  onApplied,
}: {
  idea: AssignmentIdea;
  index: number;
  courseId: string;
  onApplied: (assignmentId: string, at: string) => void;
}) {
  const [applying, startApply] = useTransition();
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const headingId = `rule-${idea.assignment_id}-title`;

  const apply = () =>
    startApply(async () => {
      setMessage(null);
      const result = await applyIdeaRule(courseId, idea.assignment_id);
      if (result.error) setMessage({ tone: 'error', text: result.error });
      else {
        onApplied(idea.assignment_id, new Date().toISOString());
        setMessage({ tone: 'success', text: result.saved ?? 'Saved.' });
      }
    });

  return (
    <li aria-labelledby={headingId} className="bg-white border border-neutral-300 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="font-semibold font-serif text-neutral-950">
          <span className="text-neutral-500 font-mono text-sm mr-1.5">#{index + 1}</span>
          {idea.assignment_title}
        </h3>
        <LevelChip level={idea.suggested_ai_level} />
      </div>
      {idea.student_comment && (
        <p className="text-sm text-neutral-800">
          <span className="font-bold">Students would see: </span>
          <span className="italic">“{idea.student_comment}”</span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={apply}
          disabled={applying}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-white border-2 border-neutral-900 text-neutral-900 hover:bg-neutral-50 disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
        >
          {applying ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
          {idea.applied_at ? 'Use this rule again' : 'Use this rule'}
        </button>
        {idea.applied_at && !message && (
          <span className="text-xs text-neutral-600">
            Used {new Date(idea.applied_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.
          </span>
        )}
      </div>
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
    </li>
  );
}
