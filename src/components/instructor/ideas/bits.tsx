'use client';

import React, { useState } from 'react';
import { Brain, Bot, Check, Copy, User } from 'lucide-react';
import { AI_LEVEL_LABELS, type AiLevel } from '@/lib/ai-levels';
import type { CourseIdeas, IdeaStep, IdeaTweaks } from '@/lib/ai-ideas-types';

/** Copies text, and says so. Falls back to selecting nothing quietly if the clipboard is blocked. */
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState('copied');
          setTimeout(() => setState('idle'), 2000);
        } catch {
          setState('failed');
        }
      }}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-neutral-400 text-neutral-800 bg-white hover:bg-neutral-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
    >
      {state === 'copied' ? <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy it yourself' : label}
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Copied to your clipboard' : ''}
      </span>
    </button>
  );
}

const LEVEL_STYLES: Record<AiLevel, string> = {
  allowed: 'bg-emerald-50 border-emerald-700 text-emerald-900',
  allowed_with_disclosure: 'bg-white border-neutral-900 text-neutral-900',
  partial: 'bg-amber-50 border-amber-700 text-amber-950',
  prohibited: 'bg-[#BA0C2F]/5 border-[#BA0C2F] text-[#9B0A27]',
};

export function LevelChip({ level }: { level: AiLevel }) {
  return (
    <span className={`inline-flex items-center text-xs font-bold px-2 py-0.5 rounded-md border ${LEVEL_STYLES[level]}`}>
      {AI_LEVEL_LABELS[level]}
    </span>
  );
}

/** The step-by-step "how students would use AI", with the thinking part called out. */
export function StepsList({ steps }: { steps: IdeaStep[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="font-hand text-2xl leading-none text-[#BA0C2F] w-6 shrink-0" aria-hidden="true">
            {i + 1}.
          </span>
          <div className="space-y-1.5 text-sm min-w-0">
            <p className="flex gap-2 text-neutral-900">
              <User className="w-4 h-4 mt-0.5 shrink-0 text-neutral-500" aria-hidden="true" />
              <span>
                <span className="sr-only">Step {i + 1}. </span>
                <strong>Student:</strong> {s.student_does}
              </span>
            </p>
            {s.ai_does && (
              <p className="flex gap-2 text-neutral-800">
                <Bot className="w-4 h-4 mt-0.5 shrink-0 text-neutral-500" aria-hidden="true" />
                <span>
                  <strong>AI:</strong> {s.ai_does}
                </span>
              </p>
            )}
            <p className="flex gap-2 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-neutral-900">
              <Brain className="w-4 h-4 mt-0.5 shrink-0 text-[#BA0C2F]" aria-hidden="true" />
              <span>
                <strong>The thinking part:</strong> {s.student_thinks}
              </span>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export type CallIdeas = (body: {
  part: 'all' | 'assignment' | 'new_assignment';
  assignmentId?: string;
  tweaks?: IdeaTweaks;
}) => Promise<{ ideas?: CourseIdeas; error?: string }>;
