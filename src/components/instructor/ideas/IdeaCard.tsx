'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { Ban, CheckCircle2, Lightbulb, Loader2, Sparkle } from 'lucide-react';
import { applyIdeaRule } from '@/app/instructor/courses/ideas-actions';
import { FormAlert } from '@/components/auth/fields';
import type { AssignmentIdea, CourseIdeas, IdeaTweaks } from '@/lib/ai-ideas-types';
import { CopyButton, LevelChip, StepsList, type CallIdeas } from './bits';
import { TweakPanel } from './TweakPanel';

export function IdeaCard({
  idea,
  index,
  courseId,
  published,
  callIdeas,
  onIdeas,
}: {
  idea: AssignmentIdea;
  index: number;
  courseId: string;
  published: boolean;
  callIdeas: CallIdeas;
  onIdeas: (ideas: CourseIdeas) => void;
}) {
  const [regenerating, setRegenerating] = useState(false);
  const [applying, startApply] = useTransition();
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [appliedAt, setAppliedAt] = useState(idea.applied_at);
  const free = idea.verdict === 'keep_ai_free';
  const cardId = `idea-${idea.assignment_id}`;
  const headingId = `${cardId}-title`;

  const regenerate = async (tweaks: IdeaTweaks) => {
    setRegenerating(true);
    setMessage(null);
    const result = await callIdeas({ part: 'assignment', assignmentId: idea.assignment_id, tweaks });
    setRegenerating(false);
    if (result.ideas) {
      onIdeas(result.ideas);
      setMessage({ tone: 'success', text: 'Here’s a new idea.' });
    } else setMessage({ tone: 'error', text: result.error ?? 'Something went wrong. Try again.' });
  };

  const apply = () =>
    startApply(async () => {
      setMessage(null);
      const result = await applyIdeaRule(courseId, idea.assignment_id);
      if (result.error) setMessage({ tone: 'error', text: result.error });
      else {
        setAppliedAt(new Date().toISOString());
        setMessage({ tone: 'success', text: result.saved ?? 'Saved.' });
      }
    });

  return (
    <article id={cardId} tabIndex={-1} aria-labelledby={headingId} className="scroll-mt-20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] bg-white border border-neutral-300 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 id={headingId} className="text-lg font-semibold font-serif text-neutral-950">
          <span className="text-neutral-500 font-mono text-sm mr-1.5">#{index + 1}</span>
          {idea.assignment_title}
        </h3>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${
            free ? 'bg-neutral-100 border-neutral-500 text-neutral-800' : 'bg-emerald-50 border-emerald-700 text-emerald-900'
          }`}
        >
          {free ? <Ban className="w-3.5 h-3.5" aria-hidden="true" /> : <Sparkle className="w-3.5 h-3.5" aria-hidden="true" />}
          {free ? 'Keep AI-free' : 'Add AI'}
        </span>
      </div>

      <p className="text-sm text-neutral-800">
        <strong>Why: </strong>
        {idea.why}
      </p>

      {free && idea.study_tip && (
        <p className="flex gap-2 text-sm text-neutral-800 bg-neutral-100 rounded-lg px-3 py-2">
          <Lightbulb className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            <strong>Study tip for students:</strong> {idea.study_tip}
          </span>
        </p>
      )}

      {!free && idea.steps.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-sm font-bold text-neutral-900">How students would use AI</h4>
          <StepsList steps={idea.steps} />
        </section>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        {idea.stays_human.length > 0 && (
          <section className="space-y-1.5">
            <h4 className="text-sm font-bold text-neutral-900">What stays the student’s own work</h4>
            <ul className="list-disc pl-5 text-sm text-neutral-800 space-y-1">
              {idea.stays_human.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </section>
        )}
        {idea.show_ai_use && (
          <section className="space-y-1.5">
            <h4 className="text-sm font-bold text-neutral-900">How students show their AI use</h4>
            <p className="text-sm text-neutral-800">{idea.show_ai_use}</p>
          </section>
        )}
      </div>

      <section className="space-y-2 border-t border-dashed border-neutral-300 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-bold text-neutral-900">Suggested rule in CompassAI:</h4>
          <LevelChip level={idea.suggested_ai_level} />
        </div>
        {idea.student_comment && <p className="text-sm italic text-neutral-700">“{idea.student_comment}”</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={apply}
            disabled={applying}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-white border-2 border-neutral-900 text-neutral-900 hover:bg-neutral-50 disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
          >
            {applying ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
            Use this rule in CompassAI
          </button>
          {appliedAt && (
            <span className="text-xs text-neutral-600">
              Used {new Date(appliedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.{' '}
              <Link href={`/instructor/courses/${courseId}`} className="underline underline-offset-2 hover:text-[#BA0C2F]">
                Confirm it on the course page
              </Link>
            </span>
          )}
        </div>
        <p className="text-xs text-neutral-600">
          This marks the assignment “Needs review”. Students don’t see the change until you confirm it on the course page.
          {published && ' Until then, students won’t see this assignment’s rule at all.'}
        </p>
      </section>

      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}

      <details className="group rounded-xl border border-neutral-300">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-neutral-900 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]">
          New assignment description for students
        </summary>
        <div className="px-4 pb-4 space-y-3">
          <p className="text-sm text-neutral-800 whitespace-pre-line">{idea.new_description}</p>
          <CopyButton text={idea.new_description} label="Copy description" />
        </div>
      </details>

      <details className="group rounded-xl border border-neutral-300">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-neutral-900 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]">
          Tweak this idea
        </summary>
        <div className="px-4 pb-4">
          <TweakPanel initial={idea.tweaks} busy={regenerating} onRegenerate={regenerate} />
        </div>
      </details>
    </article>
  );
}
