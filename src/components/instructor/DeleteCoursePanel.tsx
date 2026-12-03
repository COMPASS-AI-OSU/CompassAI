'use client';

import React, { useActionState, useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteCourse, type ActionState } from '@/app/instructor/courses/actions';
import { FormAlert, submitWithoutReset } from '@/components/auth/fields';
import { deleteConfirmWord } from '@/lib/course-delete';
import { buttonLink, secondaryButton } from './InstructorChrome';

const dangerButton = `${buttonLink} bg-[#BA0C2F] text-white hover:bg-[#990000] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer`;

/** Permanently deletes the course, after the instructor types its code to confirm. */
export function DeleteCoursePanel({
  courseId,
  code,
  published,
  assignmentCount,
}: {
  courseId: string;
  code: string | null;
  published: boolean;
  assignmentCount: number;
}) {
  const [state, formAction, pending] = useActionState<ActionState | undefined, FormData>(
    deleteCourse.bind(null, courseId),
    undefined
  );
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const word = deleteConfirmWord(code);
  const matches = typed.trim().toLowerCase() === word.toLowerCase();
  const inputId = useId();
  const fieldError = state?.fieldErrors?.confirm;

  return (
    <section aria-labelledby="delete-heading" className="rounded-2xl p-5 sm:p-6 space-y-4 border-2 border-dashed border-[#BA0C2F]/60 bg-white">
      <div className="space-y-1">
        <h2 id="delete-heading" className="text-lg font-bold text-neutral-950 flex items-center gap-2">
          <Trash2 className="w-5 h-5 text-[#BA0C2F]" aria-hidden="true" /> Delete this course
        </h2>
        <p className="text-sm text-neutral-800">
          This removes the course for good. {published ? 'If you only want to hide it from students, unpublish it instead.' : ''}
        </p>
      </div>

      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className={secondaryButton}>
          <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete course…
        </button>
      ) : (
        <form onSubmit={submitWithoutReset(formAction)} className="space-y-4">
          <div className="text-sm text-neutral-800 space-y-1.5">
            <p className="font-bold text-neutral-950">Deleting {code ?? 'this course'} also deletes:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                {assignmentCount === 1 ? 'its 1 assignment' : `all ${assignmentCount} assignments`} and their AI rules
              </li>
              <li>the syllabus PDF, the course code and any AI ideas</li>
              {published && <li>the course from every student’s My Courses, and students can no longer search for it</li>}
            </ul>
            <p className="font-semibold text-[#BA0C2F]">You can’t undo this.</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor={inputId} className="block text-sm font-bold text-neutral-900">
              Type <span className="font-mono bg-neutral-100 border border-neutral-300 rounded px-1.5 py-0.5">{word}</span> to confirm
            </label>
            <input
              id={inputId}
              name="confirm"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? `${inputId}-error` : undefined}
              className={`w-full sm:max-w-xs px-3 py-2.5 rounded-xl border-2 bg-white text-neutral-900 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] ${
                fieldError ? 'border-[#BA0C2F]' : 'border-neutral-400 focus:border-neutral-900'
              }`}
            />
            {fieldError && (
              <p id={`${inputId}-error`} className="text-sm font-semibold text-[#BA0C2F]">
                {fieldError}
              </p>
            )}
          </div>

          {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={!matches || pending} className={dangerButton}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              {pending ? 'Deleting…' : `Delete ${code ?? 'course'} forever`}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setTyped('');
              }}
              className={secondaryButton}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
