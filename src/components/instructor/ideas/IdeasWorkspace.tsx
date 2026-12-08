'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { AlertCircle, FileText, ListChecks, Loader2, RefreshCw, Sparkle, Wand2 } from 'lucide-react';
import { FormAlert } from '@/components/auth/fields';
import { WaveUnderline } from '@/components/Wave';
import type { CourseIdeas } from '@/lib/ai-ideas-types';
import type { CallIdeas } from './bits';
import { IdeaCard } from './IdeaCard';
import { AssignmentIndex, JumpNav } from './JumpNav';
import { NewAssignmentCard } from './NewAssignmentCard';
import { SuggestedRules } from './SuggestedRules';
import { SyllabusSections } from './SyllabusSections';

export type IdeasTab = 'ideas' | 'rules';

interface Props {
  courseId: string;
  courseCode: string | null;
  courseName: string | null;
  published: boolean;
  hasSyllabus: boolean;
  assignmentCount: number;
  initialIdeas: CourseIdeas | null;
  generatedAt: string | null;
  initialTab: IdeasTab;
}

export function IdeasWorkspace({ courseId, courseCode, courseName, published, hasSyllabus, assignmentCount, initialIdeas, generatedAt, initialTab }: Props) {
  const [ideas, setIdeas] = useState<CourseIdeas | null>(initialIdeas);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped after "Make all new ideas" so the syllabus picker starts fresh.
  const [round, setRound] = useState(0);
  const [tab, setTab] = useState<IdeasTab>(initialTab);

  const chooseTab = (next: IdeasTab) => {
    setTab(next);
    // Keep the tab in the address, so a reload opens the same one.
    const url = new URL(window.location.href);
    if (next === 'rules') url.searchParams.set('tab', 'rules');
    else url.searchParams.delete('tab');
    url.hash = '';
    history.replaceState(null, '', url);
  };

  const markApplied = (assignmentId: string, at: string) =>
    setIdeas((prev) =>
      prev ? { ...prev, assignments: prev.assignments.map((a) => (a.assignment_id === assignmentId ? { ...a, applied_at: at } : a)) } : prev
    );

  const callIdeas = useCallback<CallIdeas>(
    async (body) => {
      try {
        const res = await fetch(`/api/courses/${courseId}/ideas`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return { error: data.error ?? 'Something went wrong. Try again in a minute.' };
        return { ideas: data.ideas as CourseIdeas };
      } catch {
        return { error: 'We couldn’t reach CompassAI. Check your connection and try again.' };
      }
    },
    [courseId]
  );

  const generateAll = async () => {
    setGenerating(true);
    setError(null);
    const result = await callIdeas({ part: 'all' });
    setGenerating(false);
    if (result.ideas) {
      setIdeas(result.ideas);
      setRound((r) => r + 1);
    } else setError(result.error ?? 'Something went wrong. Try again.');
  };

  const hasNew = Boolean(ideas?.new_assignment);
  // Kept stable so the jump bar's highlighting isn't reset on every render.
  const sections = useMemo(
    () => [
      { id: 'how', label: 'How this works' },
      { id: 'assignments', label: 'Each assignment' },
      ...(hasNew ? [{ id: 'new-assignment', label: 'New AI assignment' }] : []),
      { id: 'syllabus', label: 'Syllabus wording' },
    ],
    [hasNew]
  );

  return (
    <div className="space-y-8">
      {ideas && <IdeasTabs tab={tab} onChange={chooseTab} />}
      {ideas && tab === 'ideas' && <JumpNav sections={sections} />}

      {(!ideas || tab === 'ideas') && <Intro hasSyllabus={hasSyllabus} />}

      {assignmentCount === 0 ? (
        <FormAlert tone="info">Add your assignments on the course page first, then come back for ideas.</FormAlert>
      ) : !ideas ? (
        <section className="bg-white border-2 border-dashed border-neutral-400 rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <Wand2 className="w-10 h-10 text-[#BA0C2F] mx-auto" aria-hidden="true" />
          <h2 className="text-2xl font-semibold font-serif text-neutral-950">Ready when you are</h2>
          <p className="text-sm text-neutral-700 max-w-md mx-auto">
            We’ll look at all {assignmentCount} assignments and suggest where AI could help students think harder, and where it
            should stay out.
          </p>
          <button
            type="button"
            onClick={generateAll}
            disabled={generating}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-base font-bold bg-[#BA0C2F] hover:bg-[#990000] text-white disabled:opacity-60 disabled:cursor-wait cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-2"
          >
            {generating ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Wand2 className="w-5 h-5" aria-hidden="true" />}
            {generating ? (hasSyllabus ? 'Reading your syllabus… this takes 1 to 2 minutes' : 'Thinking… about a minute') : 'Get AI ideas'}
          </button>
          <p role="status" aria-live="polite" className="sr-only">
            {generating ? 'Making ideas. This takes 1 to 2 minutes.' : ''}
          </p>
          {error && <FormAlert tone="error">{error}</FormAlert>}
        </section>
      ) : (
        <>
          {!ideas.used_syllabus && (
            <p className="flex gap-2 text-sm text-neutral-800 bg-amber-50 border border-amber-700/40 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
              These ideas come from your assignment titles only, because there’s no syllabus PDF. Upload one on the course page
              for ideas that fit your course better.
            </p>
          )}

          {tab === 'rules' ? (
            <div id="ideas-panel-rules" role="tabpanel" aria-labelledby="ideas-tab-rules">
              <SuggestedRules
                ideas={ideas.assignments}
                courseId={courseId}
                published={published}
                usedSyllabus={ideas.used_syllabus}
                onApplied={markApplied}
              />
            </div>
          ) : (
            <div id="ideas-panel-ideas" role="tabpanel" aria-labelledby="ideas-tab-ideas" className="space-y-8">
              <section id="assignments" tabIndex={-1} aria-labelledby="per-assignment-heading" className="space-y-4 scroll-mt-20 focus:outline-none">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 id="per-assignment-heading" className="text-2xl font-semibold font-serif text-neutral-950">
                      Ideas for each assignment
                    </h2>
                    <p className="text-xs text-neutral-600">
                      {ideas.used_syllabus ? 'Based on your syllabus' : 'Based on your assignment titles'}
                      {generatedAt &&
                        ` · Made ${new Date(generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={generateAll}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-neutral-400 text-neutral-800 bg-white hover:bg-neutral-100 disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]"
                  >
                    {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
                    {generating ? 'Making new ideas… 1 to 2 minutes' : 'Start over with all new ideas'}
                  </button>
                </div>
                {error && <FormAlert tone="error">{error}</FormAlert>}
                <AssignmentIndex ideas={ideas.assignments} />
                {ideas.assignments.map((idea, i) => (
                  <IdeaCard
                    key={`${idea.assignment_id}-${round}`}
                    idea={idea}
                    index={i}
                    callIdeas={callIdeas}
                    onIdeas={setIdeas}
                  />
                ))}
              </section>

              {ideas.new_assignment && (
                <NewAssignmentCard key={`new-${round}`} idea={ideas.new_assignment} courseId={courseId} callIdeas={callIdeas} onIdeas={setIdeas} />
              )}

              <SyllabusSections key={`syllabus-${round}`} ideas={ideas} courseCode={courseCode} courseName={courseName} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** The two tabs: the ideas themselves, and the rules to use in CompassAI. */
function IdeasTabs({ tab, onChange }: { tab: IdeasTab; onChange: (tab: IdeasTab) => void }) {
  const tabs: { id: IdeasTab; label: string; icon: typeof Sparkle }[] = [
    { id: 'ideas', label: 'Ideas for your course', icon: Sparkle },
    { id: 'rules', label: 'Suggested rules for CompassAI', icon: ListChecks },
  ];
  // Left and right arrows move between tabs, as screen reader users expect.
  const move = (e: React.KeyboardEvent, current: IdeasTab) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = current === 'ideas' ? 'rules' : 'ideas';
    onChange(next);
    document.getElementById(`ideas-tab-${next}`)?.focus();
  };
  return (
    <div role="tablist" aria-label="AI ideas" className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 bg-white border border-neutral-300 rounded-2xl">
      {tabs.map((t) => {
        const active = t.id === tab;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            id={`ideas-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`ideas-panel-${t.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => move(e, t.id)}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] ${
              active ? 'bg-[#BA0C2F] text-white' : 'text-neutral-800 hover:bg-neutral-100'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/** "How this works", in plain words for professors who don't use AI much. */
function Intro({ hasSyllabus }: { hasSyllabus: boolean }) {
  const steps = [
    {
      title: 'We read your syllabus',
      body: hasSyllabus
        ? 'CompassAI reads the syllabus you uploaded and your assignment list. Nothing changes until you say so.'
        : 'CompassAI looks at your assignment list. Upload your syllabus on the course page for better ideas.',
    },
    { title: 'You pick and tweak', body: 'Each idea explains, step by step, what students do and what the AI does. Ask for more or less AI, or a different focus.' },
    {
      title: 'You decide what students see',
      body: 'Copy new descriptions and syllabus wording. To change a rule students see, use the Suggested rules tab, then confirm it.',
    },
  ];
  return (
    <section id="how" tabIndex={-1} aria-labelledby="how-heading" className="space-y-4 scroll-mt-20 focus:outline-none">
      <h2 id="how-heading" className="text-2xl font-semibold font-serif text-neutral-950">
        How this works
      </h2>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-white border border-neutral-300 rounded-2xl p-4 space-y-1">
            <span className="font-hand text-3xl leading-none text-[#BA0C2F]">{i + 1}.</span>
            <h3 className="font-semibold font-serif text-neutral-950">{s.title}</h3>
            <p className="text-sm text-neutral-700">{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="flex gap-3 bg-white border border-neutral-300 border-l-4 border-l-[#BA0C2F] rounded-xl px-4 py-4">
        <FileText className="w-5 h-5 mt-0.5 shrink-0 text-[#BA0C2F]" aria-hidden="true" />
        <div className="space-y-1.5 text-sm text-neutral-800">
          <h3 className="font-bold text-neutral-950">Every suggestion comes from your syllabus</h3>
          {hasSyllabus ? (
            <p>
              CompassAI bases each idea and each suggested rule on the syllabus you uploaded: your assignments, what each one
              asks students to do, your course topics and schedule, and any AI policy you already have. It doesn’t borrow from
              other courses or make up readings or topics. When your syllabus says little about an assignment, the idea stays
              general and says what it assumed.
            </p>
          ) : (
            <p>
              Your course has no syllabus PDF yet, so these ideas come from your assignment titles only. Upload your syllabus on
              the course page and CompassAI will base every idea and suggested rule on it.
            </p>
          )}
          <p className="text-neutral-700">You know your course best, so read each idea before you use it.</p>
        </div>
      </div>

      <p className="text-sm text-neutral-800 bg-neutral-50 border border-neutral-300 rounded-xl px-4 py-3">
        <strong>Our rule of thumb:</strong> AI should make students <WaveUnderline>think harder</WaveUnderline>, not do the work
        for them. Every idea gives students something to judge, compare, defend or revise, and exams stay AI-free.
      </p>
    </section>
  );
}
