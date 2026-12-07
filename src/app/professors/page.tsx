import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  EyeOff,
  FileUp,
  Lightbulb,
  ListChecks,
  Lock,
  MessageSquareText,
  PencilLine,
  Sparkle,
  Wand2,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { CompassMark } from '@/components/auth/AuthShell';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PolicyBadge } from '@/components/PolicyBadge';
import { WaveDivider, WaveUnderline } from '@/components/Wave';
import type { AIPolicyStatus } from '@/types';

export const metadata: Metadata = {
  title: 'For instructors · CompassAI',
  description:
    'Upload your syllabus, confirm each assignment’s AI rule, and publish. CompassAI answers your students’ “can I use AI?” questions from your own words.',
};

const SIGN_UP = '/sign-up?role=instructor';

const primary =
  'inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#BA0C2F] hover:bg-[#8F0A24] text-white text-base font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-2 min-h-[48px]';
const quiet =
  'text-sm font-semibold text-neutral-700 underline underline-offset-4 hover:text-neutral-950 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F]';

/**
 * The public page for professors and instructors: what CompassAI does for them and one sign-up
 * button. The screens on it are drawn with our own components and labeled as examples.
 * No made-up quotes, user counts or logos.
 */
export default function ProfessorsPage() {
  return (
    <div className="paper min-h-screen bg-neutral-100 text-neutral-900 flex flex-col font-sans antialiased">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-4"
        >
          <CompassMark className="w-10 h-10 sm:w-12 sm:h-12" />
          <span className="flex items-end gap-1.5">
            <span className="text-2xl sm:text-3xl font-semibold font-serif tracking-tight text-neutral-950">Compass</span>
            <span className="text-xs font-extrabold text-[#BA0C2F] mb-1">AI</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/sign-in" className={quiet}>
            Sign in
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6">
        {/* Hero */}
        <section aria-labelledby="prof-headline" className="pt-8 sm:pt-16 pb-10 sm:pb-14 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          <div>
            <p className="font-hand text-2xl text-[#BA0C2F] -rotate-2 origin-left">for Ohio State instructors</p>
            <h1 id="prof-headline" className="mt-1 text-4xl sm:text-6xl font-semibold font-serif tracking-tight text-neutral-950 leading-[1.08]">
              Set your AI rules once. Students get them <WaveUnderline>right.</WaveUnderline>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-neutral-700 max-w-xl leading-relaxed">
              Upload your syllabus and CompassAI lists every assignment with its AI rule. You check each one, then
              students can look it up or ask, and the answer quotes your own words.
            </p>
            <Suspense fallback={<HeroActions signedIn={null} />}>
              <HeroActionsForUser />
            </Suspense>
          </div>

          <CourseReviewMock />
        </section>

        <WaveDivider className="mb-10 sm:mb-14" />

        {/* How it works */}
        <section aria-labelledby="how-heading" className="pb-12 sm:pb-16">
          <h2 id="how-heading" className="text-3xl font-semibold font-serif tracking-tight text-neutral-950">
            Ready in three steps
          </h2>
          <p className="mt-2 text-neutral-700 max-w-2xl">No setup, no Canvas changes. If you have a syllabus PDF, you’re ready.</p>
          <ol className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Step icon={FileUp} n={1} title="Upload your syllabus">
              CompassAI reads the PDF and fills in your course and every assignment, with the AI rule it found and the
              syllabus line it came from.
            </Step>
            <Step icon={ListChecks} n={2} title="Check each rule">
              Fix anything it got wrong, add a note for students, and confirm. It flags what it wasn’t sure about.
            </Step>
            <Step icon={CheckCircle2} n={3} title="Publish">
              Students search for your course and see each assignment’s rule. Give them a course code to add it in one
              step.
            </Step>
          </ol>
        </section>

        {/* You stay in control */}
        <section aria-labelledby="control-heading" className="pb-12 sm:pb-16 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div>
            <p className="font-hand text-xl text-[#BA0C2F] -rotate-1 origin-left">your course, your call</p>
            <h2 id="control-heading" className="text-3xl font-semibold font-serif tracking-tight text-neutral-950">
              You stay in control
            </h2>
            <p className="mt-2 text-neutral-700">
              CompassAI suggests. You decide. Nothing reaches students until you say so.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3">
            <Point icon={EyeOff} title="Students only see rules you’ve confirmed">
              Your course stays a draft, visible only to you, until every assignment is checked and you publish.
            </Point>
            <Point icon={PencilLine} title="Change anything, any time">
              Edit a rule mid-semester and students see the new one right away. Unpublish to hide the course again.
            </Point>
            <Point icon={Lock} title="Only you can edit your course">
              Other instructors and students can’t change it. Delete it whenever you want.
            </Point>
          </ul>
        </section>

        {/* AI ideas */}
        <section aria-labelledby="ideas-heading" className="pb-12 sm:pb-16">
          <div className="bg-white border border-neutral-300 rounded-3xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#BA0C2F]">
                <Wand2 className="w-4 h-4" aria-hidden="true" /> New: AI ideas
              </p>
              <h2 id="ideas-heading" className="mt-2 text-3xl font-semibold font-serif tracking-tight text-neutral-950">
                Not sure how AI fits your course? Get ideas.
              </h2>
              <p className="mt-3 text-neutral-700">
                CompassAI reads your syllabus and suggests, for each assignment, whether to add AI or keep it AI-free, in
                plain steps, no tech background needed.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-neutral-800">
                <Tick>Every idea gives students something to judge, compare or defend, so AI makes them think harder.</Tick>
                <Tick>Exams and quizzes always stay AI-free.</Tick>
                <Tick>Ask for more or less AI, or a different focus, and get a new idea.</Tick>
                <Tick>Get a new assignment description, one new AI-based assignment, and syllabus wording to copy or download.</Tick>
              </ul>
            </div>
            <IdeaMock />
          </div>
        </section>

        {/* What students see */}
        <section aria-labelledby="students-heading" className="pb-12 sm:pb-16 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <StudentMock />
          <div className="lg:order-first">
            <h2 id="students-heading" className="text-3xl font-semibold font-serif tracking-tight text-neutral-950">
              What your students see
            </h2>
            <p className="mt-3 text-neutral-700">
              Each assignment in due-date order with its rule and your note. When they ask Compass “can I use AI for
              this?”, it answers <strong>Allowed</strong>, <strong>Not allowed</strong> or <strong>Ask your instructor</strong>,
              and shows the syllabus line it used.
            </p>
            <p className="mt-3 text-neutral-700">
              Fewer “is this allowed?” emails, and fewer students guessing their way into a COAM case.
            </p>
            <Link href="/courses" className={`mt-4 inline-flex items-center gap-1.5 ${quiet}`}>
              Browse published courses <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Questions */}
        <section aria-labelledby="faq-heading" className="pb-12 sm:pb-16">
          <h2 id="faq-heading" className="text-3xl font-semibold font-serif tracking-tight text-neutral-950">
            Questions instructors ask
          </h2>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Faq q="Who can sign up as an instructor?">
              Anyone with an @osu.edu email and the instructor code from the CompassAI team. Students sign up without a
              code.
            </Faq>
            <Faq q="What if it reads my syllabus wrong?">
              You check every assignment before publishing, and the syllabus line it used is right there to compare.
              Anything you don’t confirm stays hidden.
            </Faq>
            <Faq q="Can students see my drafts?">
              No. Drafts, unconfirmed assignments and AI ideas are only visible to you.
            </Faq>
            <Faq q="Does Compass give students answers to the work?">
              No. It only tells them what your rules allow, using your syllabus. It doesn’t do assignments.
            </Faq>
          </div>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="cta-heading" className="pb-14 sm:pb-20">
          <div className="theme-keep bg-[#BA0C2F] text-white rounded-3xl p-6 sm:p-10 text-center space-y-4 -rotate-[0.3deg]">
            <h2 id="cta-heading" className="text-3xl sm:text-4xl font-semibold font-serif tracking-tight">
              Bring your syllabus. We’ll do the rest.
            </h2>
            <p className="text-white/90 max-w-xl mx-auto">It takes a few minutes to set up a course, and students can start using it as soon as you publish.</p>
            <Suspense fallback={<ClosingAction signedIn={null} />}>
              <ClosingActionForUser />
            </Suspense>
          </div>
        </section>
      </main>

      <footer className="w-full py-4 border-t border-neutral-300 bg-neutral-50 text-center text-xs text-neutral-600 px-4">
        CompassAI · The Ohio State University COAM Syllabus Companion ·{' '}
        <Link href="/" className="underline underline-offset-2 hover:text-neutral-900">
          For students
        </Link>
      </footer>
    </div>
  );
}

// ---------- buttons that change once someone is signed in ----------

type SignedIn = 'instructor' | 'student' | null;

async function readSignedIn(): Promise<SignedIn> {
  const user = await getCurrentUser();
  if (!user) return null;
  return user.role === 'instructor' ? 'instructor' : 'student';
}

async function HeroActionsForUser() {
  return <HeroActions signedIn={await readSignedIn()} />;
}

async function ClosingActionForUser() {
  return <ClosingAction signedIn={await readSignedIn()} />;
}

function HeroActions({ signedIn }: { signedIn: SignedIn }) {
  if (signedIn === 'instructor') {
    return (
      <div className="mt-6">
        <Link href="/instructor" className={primary}>
          Go to your courses <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-6 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <Link href={SIGN_UP} className={primary}>
          Sign up as an instructor <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        <Link href="/courses" className={`${quiet} self-center sm:self-auto`}>
          See what students see
        </Link>
      </div>
      <p className="text-sm text-neutral-600">
        {signedIn === 'student'
          ? 'You’re signed in as a student. Sign out first, then sign up with the instructor code.'
          : 'Use your @osu.edu email and the instructor code from the CompassAI team.'}
      </p>
    </div>
  );
}

function ClosingAction({ signedIn }: { signedIn: SignedIn }) {
  const cls =
    'inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#8F0A24] hover:bg-[#FBEFF1] text-base font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#BA0C2F] min-h-[48px]';
  return signedIn === 'instructor' ? (
    <Link href="/instructor/courses/new" className={cls}>
      <FileUp className="w-4 h-4" aria-hidden="true" /> Add a course
    </Link>
  ) : (
    <Link href={SIGN_UP} className={cls}>
      Sign up as an instructor <ArrowRight className="w-4 h-4" aria-hidden="true" />
    </Link>
  );
}

// ---------- small pieces ----------

function Step({
  icon: Icon,
  n,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="bg-white border border-neutral-300 rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <span className="font-hand text-3xl leading-none text-[#BA0C2F]">{n}.</span>
        <Icon className="w-4 h-4 text-neutral-500" aria-hidden={true} />
      </div>
      <h3 className="mt-2 text-lg font-semibold font-serif text-neutral-950">{title}</h3>
      <p className="mt-1 text-sm text-neutral-700">{children}</p>
    </li>
  );
}

function Point({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3 bg-white border border-neutral-300 rounded-2xl p-4">
      <Icon className="w-5 h-5 mt-0.5 shrink-0 text-[#BA0C2F]" aria-hidden={true} />
      <div>
        <h3 className="font-bold text-neutral-950">{title}</h3>
        <p className="mt-0.5 text-sm text-neutral-700">{children}</p>
      </div>
    </li>
  );
}

function Tick({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-neutral-300 rounded-2xl p-5">
      <h3 className="font-bold text-neutral-950">{q}</h3>
      <p className="mt-1 text-sm text-neutral-700">{children}</p>
    </div>
  );
}

/** Marks a drawn screen as an example, for people and screen readers. */
function ExampleTag({ children = 'Example' }: { children?: React.ReactNode }) {
  return <span className="font-hand text-lg text-[#BA0C2F] leading-none">{children}</span>;
}

// ---------- drawn screens (examples, not real courses) ----------

const EXAMPLE_ASSIGNMENTS: { title: string; due: string; status: AIPolicyStatus; label: string; confirmed: boolean }[] = [
  { title: 'Reading response 1', due: 'Sep 5', status: 'allowed_with_disclosure', label: 'Allowed with disclosure', confirmed: true },
  { title: 'Case analysis', due: 'Sep 26', status: 'partial_allowed', label: 'Partial', confirmed: true },
  { title: 'Midterm exam', due: 'Oct 10', status: 'strictly_prohibited', label: 'Prohibited', confirmed: true },
  { title: 'Final project', due: 'Dec 5', status: 'allowed', label: 'Allowed', confirmed: false },
];

function CourseReviewMock() {
  return (
    <figure className="m-0 rotate-1">
      <div className="bg-white border border-neutral-300 rounded-2xl shadow-sm p-4 sm:p-5 space-y-3" aria-hidden="true">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-neutral-950">Your course · Autumn</p>
            <p className="text-xs text-neutral-600">Read from your syllabus PDF</p>
          </div>
          <span className="text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded border border-neutral-400 text-neutral-800">Draft</span>
        </div>
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {EXAMPLE_ASSIGNMENTS.map((a) => (
            <li key={a.title} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
              {a.confirmed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              ) : (
                <Circle className="w-4 h-4 shrink-0 text-amber-700" />
              )}
              <div className="flex-1 min-w-[8rem]">
                <p className="text-sm font-semibold text-neutral-950">{a.title}</p>
                <p className="text-xs text-neutral-600">Due {a.due}</p>
              </div>
              <PolicyBadge status={a.status} label={a.label} size="sm" />
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-neutral-800">3 of 4 confirmed</p>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-neutral-200 text-neutral-600">
            Publish
          </span>
        </div>
      </div>
      <figcaption className="mt-2 text-center">
        <ExampleTag>example: checking a course before publishing</ExampleTag>
      </figcaption>
    </figure>
  );
}

function IdeaMock() {
  return (
    <figure className="m-0 -rotate-[0.6deg]">
      <div className="bg-neutral-50 border border-neutral-300 rounded-2xl p-4 sm:p-5 space-y-3" aria-hidden="true">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold font-serif text-neutral-950">Case analysis</p>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border bg-emerald-50 border-emerald-700 text-emerald-900">
            <Sparkle className="w-3.5 h-3.5" /> Add AI
          </span>
        </div>
        <p className="text-sm font-bold text-neutral-900">How students would use AI</p>
        <ol className="space-y-2 text-sm">
          {[
            ['Write your own analysis first.', 'Asks an AI chatbot for 3 counterarguments.'],
            ['Pick the strongest one.', 'Explains it in more detail.'],
          ].map(([student, ai], i) => (
            <li key={i} className="bg-white border border-neutral-200 rounded-xl p-3 space-y-1">
              <p className="text-neutral-800">
                <span className="font-bold">Student:</span> {student}
              </p>
              <p className="text-neutral-800">
                <span className="font-bold">AI:</span> {ai}
              </p>
            </li>
          ))}
        </ol>
        <p className="flex gap-2 text-sm text-neutral-900 bg-amber-50 border border-amber-700/30 rounded-xl px-3 py-2">
          <Lightbulb className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
          <span>
            <strong>The thinking part:</strong> in your own words, explain why the counterargument fails, or change your
            conclusion.
          </span>
        </p>
      </div>
      <figcaption className="mt-2 text-center">
        <ExampleTag>example idea</ExampleTag>
      </figcaption>
    </figure>
  );
}

function StudentMock() {
  return (
    <figure className="m-0 rotate-[0.6deg]">
      <div className="bg-white border border-neutral-300 rounded-2xl shadow-sm p-4 sm:p-5 space-y-3" aria-hidden="true">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-neutral-950">Economics 2001.01 · Test 2</span>
          <PolicyBadge status="strictly_prohibited" label="Prohibited" size="sm" />
        </div>
        <div className="flex justify-end">
          <p className="max-w-[85%] bg-neutral-100 border border-neutral-300 rounded-2xl rounded-br-md px-3 py-2 text-sm text-neutral-900">
            Can I use ChatGPT to make practice questions for Test 2?
          </p>
        </div>
        <div className="flex gap-2">
          <MessageSquareText className="w-5 h-5 mt-1 shrink-0 text-[#BA0C2F]" />
          <div className="space-y-2 text-sm text-neutral-900">
            <p>
              <strong>Allowed for studying.</strong> Your instructor allows AI to study for this test, but not during it.
            </p>
            <blockquote className="border-l-4 border-[#BA0C2F] pl-3 italic text-neutral-700">
              “AI Allowed for Studying, not on test.”
            </blockquote>
          </div>
        </div>
      </div>
      <figcaption className="mt-2 text-center">
        <ExampleTag>example question, real syllabus rule</ExampleTag>
      </figcaption>
    </figure>
  );
}

