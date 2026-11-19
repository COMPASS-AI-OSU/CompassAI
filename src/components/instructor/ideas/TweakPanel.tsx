'use client';

import React, { useId, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import {
  IDEA_AMOUNTS,
  IDEA_AMOUNT_LABELS,
  IDEA_FOCUSES,
  IDEA_FOCUS_LABELS,
  TWEAK_NOTE_MAX,
  type IdeaAmount,
  type IdeaFocus,
  type IdeaTweaks,
} from '@/lib/ai-ideas-types';

/** "Tweak this idea": plain choices instead of writing instructions for an AI. */
export function TweakPanel({
  initial,
  busy,
  onRegenerate,
  amountHelp = true,
}: {
  initial: IdeaTweaks;
  busy: boolean;
  onRegenerate: (tweaks: IdeaTweaks) => void;
  amountHelp?: boolean;
}) {
  const [amount, setAmount] = useState<IdeaAmount | null>(initial.amount);
  const [focus, setFocus] = useState<IdeaFocus[]>(initial.focus);
  const [note, setNote] = useState(initial.note);
  const id = useId();

  const chip = (selected: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] ${
      selected ? 'bg-ink text-paper border-transparent' : 'bg-white text-neutral-800 border-neutral-400 hover:bg-neutral-100'
    }`;

  return (
    <div className="space-y-4 rounded-xl border border-dashed border-neutral-400 bg-neutral-50 p-4">
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-neutral-900">How much AI?</legend>
        {amountHelp && <p className="text-xs text-neutral-600">A little means one quick step, like brainstorming. A lot means AI helps at several stages.</p>}
        <div className="flex flex-wrap gap-2">
          {IDEA_AMOUNTS.map((a) => (
            <button key={a} type="button" aria-pressed={amount === a} onClick={() => setAmount(amount === a ? null : a)} className={chip(amount === a)}>
              {IDEA_AMOUNT_LABELS[a]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-neutral-900">What should AI help with? <span className="font-normal text-neutral-600">(pick any)</span></legend>
        <div className="flex flex-wrap gap-2">
          {IDEA_FOCUSES.map((f) => {
            const on = focus.includes(f);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => setFocus(on ? focus.filter((x) => x !== f) : [...focus, f])}
                className={chip(on)}
              >
                {IDEA_FOCUS_LABELS[f]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-note`} className="block text-sm font-bold text-neutral-900">
          Anything else? <span className="font-normal text-neutral-600">(optional)</span>
        </label>
        <p className="text-xs text-neutral-600">For example: “Students are first-years” or “Keep it under two hours of work.”</p>
        <textarea
          id={`${id}-note`}
          rows={2}
          value={note}
          maxLength={TWEAK_NOTE_MAX}
          onChange={(e) => setNote(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white border-2 border-neutral-400 focus:border-neutral-900 rounded-lg text-neutral-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
        />
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => onRegenerate({ amount, focus, note: note.trim() })}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#BA0C2F] hover:bg-[#990000] text-white disabled:opacity-60 disabled:cursor-wait cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-2"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="w-4 h-4" aria-hidden="true" />}
        {busy ? 'Writing a new idea…' : 'Make a new idea'}
      </button>
    </div>
  );
}
