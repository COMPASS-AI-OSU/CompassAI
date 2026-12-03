'use client';

import React, { useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { CourseIdeas } from '@/lib/ai-ideas-types';
import { CopyButton } from './bits';

interface Section {
  heading: string;
  body: string;
}

/** Turns "COMPSTD 2340" into a safe file name. */
function fileName(courseCode: string | null): string {
  const base = (courseCode ?? 'course').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'course';
  return `${base}-AI-syllabus-sections.docx`;
}

/**
 * Updated AI sections for the syllabus: a course-wide policy plus the wording for each assignment
 * the professor ticks. Copy them, or download a Word file to paste from. The rest of their
 * syllabus isn't touched.
 */
export function SyllabusSections({ ideas, courseCode, courseName }: { ideas: CourseIdeas; courseCode: string | null; courseName: string | null }) {
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(ideas.assignments.filter((a) => a.verdict === 'add_ai').map((a) => a.assignment_id))
  );
  const [includeNew, setIncludeNew] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const sections = useMemo<Section[]>(() => {
    const list: Section[] = [{ heading: 'Use of AI in this course', body: ideas.course_policy }];
    for (const a of ideas.assignments) {
      if (picked.has(a.assignment_id) && a.syllabus_wording) list.push({ heading: a.assignment_title, body: a.syllabus_wording });
    }
    if (includeNew && ideas.new_assignment?.syllabus_wording) {
      list.push({ heading: ideas.new_assignment.title, body: ideas.new_assignment.syllabus_wording });
    }
    return list;
  }, [ideas, picked, includeNew]);

  const asText = sections.map((s) => `${s.heading}\n${s.body}`).join('\n\n');

  const download = async () => {
    setDownloading(true);
    setDownloadError(false);
    try {
      // Loaded only when someone downloads, so the page stays light.
      const { Document, HeadingLevel, Packer, Paragraph } = await import('docx');
      const title = [courseCode, courseName].filter(Boolean).join(': ');
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({ text: title ? `${title}: AI sections for the syllabus` : 'AI sections for the syllabus', heading: HeadingLevel.HEADING_1 }),
              ...sections.flatMap((s, i) => [
                new Paragraph({ text: s.heading, heading: i === 0 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3 }),
                ...s.body.split(/\n+/).map((line) => new Paragraph({ text: line })),
              ]),
            ],
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName(courseCode);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section id="syllabus" tabIndex={-1} aria-labelledby="syllabus-sections-heading" className="scroll-mt-20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] bg-white border border-neutral-300 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="space-y-1">
        <h2 id="syllabus-sections-heading" className="text-2xl font-semibold font-serif text-neutral-950">
          Updated syllabus sections
        </h2>
        <p className="text-sm text-neutral-700">
          Paste these into your syllabus where you talk about AI. Nothing else in your syllabus changes.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-neutral-900">Include these assignments</legend>
        <div className="grid sm:grid-cols-2 gap-2">
          {ideas.assignments.map((a) => (
            <label key={a.assignment_id} className="flex items-start gap-2 text-sm text-neutral-900 cursor-pointer">
              <input
                type="checkbox"
                className="accent-[#BA0C2F] w-4 h-4 mt-0.5"
                checked={picked.has(a.assignment_id)}
                onChange={(e) => {
                  const next = new Set(picked);
                  if (e.target.checked) next.add(a.assignment_id);
                  else next.delete(a.assignment_id);
                  setPicked(next);
                }}
              />
              <span>
                {a.assignment_title}
                <span className="text-neutral-500"> · {a.verdict === 'add_ai' ? 'Add AI' : 'AI-free'}</span>
              </span>
            </label>
          ))}
          {ideas.new_assignment && (
            <label className="flex items-start gap-2 text-sm text-neutral-900 cursor-pointer">
              <input type="checkbox" className="accent-[#BA0C2F] w-4 h-4 mt-0.5" checked={includeNew} onChange={(e) => setIncludeNew(e.target.checked)} />
              <span>
                {ideas.new_assignment.title}
                <span className="text-neutral-500"> · new</span>
              </span>
            </label>
          )}
        </div>
      </fieldset>

      <div className="rounded-xl border border-neutral-300 bg-neutral-50 p-4 space-y-4 max-h-[28rem] overflow-y-auto" tabIndex={0} aria-label="Preview of the syllabus sections">
        {sections.map((s, i) => (
          <div key={i} className="space-y-1">
            <p className={i === 0 ? 'font-serif text-lg font-semibold text-neutral-950' : 'font-bold text-neutral-950'}>{s.heading}</p>
            <p className="text-sm text-neutral-800 whitespace-pre-line">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <CopyButton text={asText} label="Copy all" />
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-ink text-paper hover:opacity-90 disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BA0C2F] focus-visible:ring-offset-2"
        >
          {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Download className="w-3.5 h-3.5" aria-hidden="true" />}
          Download as Word (.docx)
        </button>
        {downloadError && (
          <span role="alert" className="text-xs font-semibold text-[#9B0A27]">
            The download didn’t work. Use Copy all instead.
          </span>
        )}
      </div>
    </section>
  );
}
