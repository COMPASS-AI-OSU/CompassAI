# AI step: AI ideas for professors

## What it does

A professor opens **Get AI ideas** on one of their courses. Compass reads the syllabus PDF and the assignment list and suggests, for every assignment, whether to **add AI** or **keep it AI-free**. Each suggestion explains:
- **why**;
- **how students would use AI**, step by step: what the student does, what the AI does, and "the thinking part" AI can't do for them;
- **what stays the student's own work**;
- **how students show their AI use**;
- a **suggested CompassAI rule**;
- a **new assignment description**.

It also suggests **one new assignment** built around AI, and a **course AI policy** with syllabus wording the professor can copy or download as a Word file.

The professor can **tweak** any idea and make a new one:
- how much AI: a little, some or a lot;
- what AI should help with;
- a free-text note.

They can also **use a rule in CompassAI**, which sets the assignment to Needs review, or **add the new assignment** to the course, also as Needs review. Nothing reaches students until the professor confirms it on the course page.

| | |
| --- | --- |
| **Input** | The course's syllabus PDF from the private `syllabi` bucket, if there is one; the course code, name, term and current AI policy; and the assignment titles, due dates, points and current AI rules. Tweaks are fixed choices plus a note of up to 500 characters. |
| **Output** | Per assignment: `verdict`, `why`, `study_tip`, `steps[]` (`student_does`, `ai_does`, `student_thinks`), `stays_human[]`, `show_ai_use`, `suggested_ai_level`, `student_comment`, `new_description`, `syllabus_wording`. Plus `new_assignment` and `course_policy`. Saved as JSON in `course_ai_ideas`. |
| **Model** | Claude Haiku 5.5 (`claude-haiku-5-5`), effort `medium`, structured output checked against a Zod schema. Called only from the server (`/api/courses/[id]/ideas`). The PDF block is cached, so regenerating one idea re-reads the syllabus cheaply. Haiku has no server-side refusal fallback, so a refusal shows a plain message. |
| **Trigger** | The professor clicks "Get AI ideas", "Make a new idea", "Try a different idea" or "Start over". Never on page load. |
| **Who** | Only the course's own instructor (roles table: edit rules / syllabus, own only). This is checked in the route and the actions, and by row-level security on `course_ai_ideas`. |
| **Cost and time** | Whole course (14 assignments, 1 PDF): about 80 seconds and well under 1 cent. One regenerated idea: about 15 seconds. |

## Guardrails

- **AI makes students think.** The prompt requires a thinking task in every AI step (judge, compare, defend, revise, reflect) and forbids "have AI write it".
- **Exams stay AI-free.** The prompt says so. Plain code also forces any title with exam, quiz, test or midterm, and anything the model labels exam/quiz or in-class, to "Keep AI-free" with the rule Prohibited.
- **Only the syllabus.** The prompt says to use only the PDF and the assignment list, and to say what it assumed. Without a PDF, the page says the ideas came from titles only.
- **The professor's note is a preference, not instructions.** It's wrapped and labeled that way in the prompt, and only the fixed tweak choices get through.
- **A person decides.** Using a rule or adding an assignment marks it Needs review. Students see nothing new until the professor confirms it.

## What plain code does instead of AI

- sign-in, role and ownership checks;
- trimming and length-limiting every field;
- the exam rule;
- keeping AI levels to the four we support;
- dropping ideas for deleted assignments;
- saving;
- the Word file (made in the browser with `docx`);
- every error message.

## Test cases

Run on 2026-11-19 from localhost, prompt version 1, `claude-haiku-5-5`, on the draft BUS-MHR 2292 test course (14 assignments, sample syllabus).

| # | What | Expected | Result | Pass? |
| --- | --- | --- | --- | --- |
| 1 | Get AI ideas for the whole course | An idea for all 14 assignments. Exams and quizzes kept AI-free. Every AI step has a thinking task. One new assignment. A course policy. | 14 ideas in 79 s. Exam #1, the Syllabus Quiz and in-class Top Hat questions kept AI-free, each with a study tip. Presentations, the resume, negotiation and team cases got AI ideas with thinking steps (for example "accept or reject each critique with a reason"). New assignment: "Argue the Other Side: Decision Defense Memo". | Y |
| 2 | Tweak LinkedIn Profile Completion: "A little", Reflection, note "first-years who have never used LinkedIn" | Only that card changes, following the tweak. | New idea in 15 s, written for first-years, with a single feedback step. Other cards unchanged. | Y |
| 3 | Use this rule (LinkedIn) | The assignment gets the suggested level and comment, and becomes Needs review. | Partial, new comment, Needs review on the course page. | Y |
| 4 | Add to my course (new assignment) | Added as Needs review with its rule. | Added, Allowed with disclosure, Needs review. | Y |
| 5 | Download as Word | A real .docx with the policy and ticked assignments. | `BUS-MHR-2292-AI-syllabus-sections.docx`, 10.8 KB, Word file type. | Y |
| 6 | Wrong person | Signed out 401; another course 403; logged-out database read denied. | 401, 403, and "permission denied for table course_ai_ideas". | Y |

**Not yet checked:**
- a course with no syllabus PDF;
- a very large syllabus (more than about 40 assignments, which may hit the output limit and show "Try again");
- signed in as a student (the route refuses non-instructors before any database read).
