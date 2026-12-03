'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { Loader2, PlusCircle } from 'lucide-react';
import { addIdeaAssignment } from '@/app/instructor/courses/ideas-actions';
import { FormAlert } from '@/components/auth/fields';
import type { CourseIdeas, IdeaTweaks, NewAssignmentIdea } from '@/lib/ai-ideas-types';
import { CopyButton, LevelChip, StepsList, type CallIdeas } from './bits';
import { TweakPanel } from './TweakPanel';

/** One brand-new assignment built around AI that makes students think. */
export function NewAssignmentCard({
  idea,
  courseId,
  callIdeas,
  onIdeas,
}: {
  idea: NewAssignmentIdea;
  courseId: string;
  callIdeas: CallIdeas;
  onIdeas: (ideas: CourseIdeas) => void;
}) {
  const [regenerating, setRegenerating] = useState(false);
  const [adding, startAdd] = useTransition();
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [added, setAdded] = useState(Boolean(idea.added_assignment_id));

  const regenerate = async (tweaks: IdeaTweaks) => {
    setRegenerating(true);
    setMessage(null);
    const result = await callIdeas({ part: 'new_assignment', tweaks });
    setRegenerating(false);
    if (result.ideas) {
      onIdeas(result.ideas);
      setAdded(false);
      setMessage({ tone: 'success', text: 'Here’s a different assignment idea.' });
    } else setMessage({ tone: 'error', text: result.error ?? 'Something went wrong. Try again.' });
  };

  const add = () =>
    startAdd(async () => {
      setMessage(null);
      const result = await addIdeaAssignment(courseId);
      if (result.error) setMessage({ tone: 'error', text: result.error });
      else {
        setAdded(true);
        setMessage({ tone: 'success', text: result.saved ?? 'Added.' });
      }
    });

  return (
    <article id="new-assignment" tabIndex={-1} aria-labelledby="new-idea-heading" className="scroll-mt-20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] bg-white border-2 border-[#BA0C2F]/40 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="space-y-1">
        <p className="font-hand text-xl text-[#BA0C2F] -rotate-1 origin-left">a new assignment to try</p>
        <h3 id="new-idea-heading" className="text-xl font-semibold font-serif text-neutral-950">
          {idea.title}
        </h3>
        {idea.fits_where && <p className="text-sm text-neutral-600">Fits: {idea.fits_where}</p>}
      </div>

      <p className="text-sm text-neutral-800">
        <strong>What students learn: </strong>
        {idea.what_students_learn}
      </p>

      {idea.steps.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-sm font-bold text-neutral-900">How it works</h4>
          <StepsList steps={idea.steps} />
        </section>
      )}

      {idea.grading.length > 0 && (
        <section className="space-y-1.5">
          <h4 className="text-sm font-bold text-neutral-900">What to grade</h4>
          <ul className="list-disc pl-5 text-sm text-neutral-800 space-y-1">
            {idea.grading.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-bold text-neutral-900">Suggested rule:</h4>
          <LevelChip level={idea.suggested_ai_level} />
        </div>
        <details className="rounded-xl border border-neutral-300">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-neutral-900 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]">
            Assignment description for students
          </summary>
          <div className="px-4 pb-4 space-y-3">
            <p className="text-sm text-neutral-800 whitespace-pre-line">{idea.description}</p>
            <CopyButton text={idea.description} label="Copy description" />
          </div>
        </details>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={add}
          disabled={adding || added}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#BA0C2F] hover:bg-[#990000] text-white disabled:opacity-60 cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-2"
        >
          {adding ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <PlusCircle className="w-4 h-4" aria-hidden="true" />}
          {added ? 'Added to your course' : 'Add to my course'}
        </button>
        {added && (
          <Link href={`/instructor/courses/${courseId}`} className="text-sm font-bold underline underline-offset-4 hover:text-[#BA0C2F]">
            Set its due date on the course page
          </Link>
        )}
      </div>

      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}

      <details className="rounded-xl border border-neutral-300">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-neutral-900 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]">
          Try a different idea
        </summary>
        <div className="px-4 pb-4">
          <TweakPanel initial={idea.tweaks} busy={regenerating} onRegenerate={regenerate} />
        </div>
      </details>
    </article>
  );
}
