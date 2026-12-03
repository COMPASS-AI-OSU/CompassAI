'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUp, Ban, Sparkle } from 'lucide-react';
import type { AssignmentIdea } from '@/lib/ai-ideas-types';

export interface JumpSection {
  id: string;
  label: string;
}

/** Scrolls to a section (smoothly unless the person prefers less motion) and moves keyboard focus there. */
export function jumpTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  target.focus({ preventScroll: true });
  history.replaceState(null, '', `#${id}`);
}

function onJump(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
  // Let people open in a new tab or window as usual.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  jumpTo(id);
}

/** A bar that stays at the top of the screen with a button for each part of the page. */
export function JumpNav({ sections }: { sections: JumpSection[] }) {
  const [active, setActive] = useState<string | null>(null);

  // Highlight the part of the page that's on screen.
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => Boolean(el));
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.boundingClientRect.top);
          else visible.delete(entry.target.id);
        }
        const first = sections.find((s) => visible.has(s.id));
        setActive(first?.id ?? null);
      },
      { rootMargin: '-90px 0px -55% 0px' }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav
      aria-label="Jump to a part of this page"
      className="sticky top-0 z-20 -mx-4 sm:mx-0 px-4 sm:px-2 py-2 bg-neutral-100/95 backdrop-blur border-b sm:border sm:rounded-2xl border-neutral-300"
    >
      <ul className="flex gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => onJump(e, s.id)}
              aria-current={active === s.id ? 'location' : undefined}
              className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] ${
                active === s.id ? 'bg-[#BA0C2F] text-white' : 'bg-white border border-neutral-300 text-neutral-800 hover:border-[#BA0C2F]'
              }`}
            >
              {s.label}
            </a>
          </li>
        ))}
        <li className="ml-auto">
          <button
            type="button"
            onClick={() => {
              const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
              history.replaceState(null, '', window.location.pathname);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold text-neutral-700 hover:text-[#BA0C2F] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" /> Top
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** A button for every assignment, so a professor can go straight to the one they care about. */
export function AssignmentIndex({ ideas }: { ideas: AssignmentIdea[] }) {
  const addCount = ideas.filter((i) => i.verdict !== 'keep_ai_free').length;
  return (
    <div className="space-y-2">
      <p className="text-sm text-neutral-700">
        <strong className="text-neutral-900">{addCount}</strong> with AI ideas ·{' '}
        <strong className="text-neutral-900">{ideas.length - addCount}</strong> kept AI-free. Pick one to jump to it.
      </p>
      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ideas.map((idea, i) => {
          const free = idea.verdict === 'keep_ai_free';
          const id = `idea-${idea.assignment_id}`;
          return (
            <li key={idea.assignment_id}>
              <a
                href={`#${id}`}
                onClick={(e) => onJump(e, id)}
                className="flex items-center gap-2 h-full bg-white border border-neutral-300 hover:border-[#BA0C2F] rounded-xl px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
              >
                <span className="text-neutral-500 font-mono text-xs w-6 shrink-0">#{i + 1}</span>
                <span className="flex-1 min-w-0 truncate font-semibold text-neutral-900">{idea.assignment_title}</span>
                <span
                  className={`inline-flex items-center gap-1 shrink-0 text-xs font-bold px-2 py-0.5 rounded-md border ${
                    free ? 'bg-neutral-100 border-neutral-500 text-neutral-800' : 'bg-emerald-50 border-emerald-700 text-emerald-900'
                  }`}
                >
                  {free ? <Ban className="w-3 h-3" aria-hidden="true" /> : <Sparkle className="w-3 h-3" aria-hidden="true" />}
                  {free ? 'AI-free' : 'Add AI'}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
