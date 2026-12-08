# CompassAI: Handoff

Never write a password, key, or secret value here. Write only names, and where
each value is kept.

Nobody on our team keeps working on CompassAI after Wed, Dec 9. This file is how
someone restarts it: a new team, Builders Studio, or an OSU office.

# Keep It Running

## 1. What it is, and where it stands
OSU students ask whether AI is allowed on an assignment, and CompassAI answers
from their professor's syllabus, quoting the line it used. Instructors turn a
syllabus PDF into checked rules. Live at
https://compassai-devendranvishal-commits.vercel.app
- North Star: students who got a Compass answer about their own assignment in
  the last 30 days: 1 of 3 student accounts (Oct 31 to Nov 30).
- Visitors: 41, and 0 strangers signed up (Nov 10 to Nov 30).
- Full numbers: results.md.

## 2. Run it on a laptop
1. Clone the repo, and run `npm install`.
2. Create `.env.local` in the repo root with these six variables. The values are
   kept in the Vercel project's environment variable settings (Vishal's
   account). `.env.local` is git-ignored: never commit it.
   - `NEXT_PUBLIC_SUPABASE_URL` (public)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public, the only public key)
   - `SUPABASE_URL` (server only)
   - `SUPABASE_SECRET_KEY` (server only; skips row-level security, so use it
     only in `src/lib/supabase/admin.ts`)
   - `ANTHROPIC_API_KEY` (server only; the Anthropic SDK reads it)
   - `INSTRUCTOR_SIGNUP_CODE` (server only; the code instructors enter to get
     instructor access)
3. Run `npm run dev`, and open http://localhost:3000.

Before every commit, run `npm run build` and fix every error. Read `CLAUDE.md`
first: it has the team rules and who may see what.

Database changes are SQL files in `supabase/migrations/`. Each one was run by
hand in the Supabase SQL Editor, oldest first. A new database needs all of them,
in filename order.

## 3. Deploy it
Vishal owns the Vercel project. The repo is public, on GitHub at
COMPASS-AI-OSU/CompassAI.
- `main` is protected: a change needs a pull request, 1 approval, and a passing
  Vercel check. Merging it into `main` goes live in a few minutes.
- Every pull request gets a preview link from Vercel to test before merging.
- If someone else takes over, transfer the Vercel project to them first, then
  push a small change and check that it goes live.

## 4. Accounts and keys
| Service | Owner | Second owner |
|---|---|---|
| GitHub repo (COMPASS-AI-OSU organization) | Vishal (admin) | Dylan and Nathan (maintain) |
| Vercel project | Vishal | None |
| Supabase database | Vishal | None |
| Anthropic API key | [ASK THE TEAM: whose Anthropic account the key belongs to] | None |
| Instructor code (`INSTRUCTOR_SIGNUP_CODE`) | Nathan | Vishal (in Vercel settings) |

The app sends no sign-in email of its own. Password-reset emails use Supabase's
built-in sender.

What has to move before someone leaves: nobody continues, so nothing moves to a
teammate. If an OSU office or a new team takes it over, Vishal transfers the
Vercel project and the Supabase project to them, and they make a new Anthropic
API key. Until then, the Anthropic key only costs money when someone uses it.

## 5. Data
We store OSU emails, password hashes (held by Supabase, never by our code),
optional first names, students' questions and Compass's answers, syllabus PDFs,
and an events table with anonymous visit IDs and channel tags (no names, emails
or question text). We never ask for a student ID.

Nobody has approved this. If CompassAI keeps running, OSU's privacy and data
office should approve it first. If it stops, we delete the user data by
[ASK THE TEAM: the date we delete it, and who does it].

## 6. Our repeatable process: setting up an instructor's course
| Step | Who | A tool, or a person? |
|---|---|---|
| Starts when: an instructor asks to add a course | | |
| 1. Give the instructor the instructor code. They create an account with their @osu.edu email and turn on "I'm an instructor." | Our team | A person |
| 2. The instructor uploads the syllabus PDF under Add a course. Claude reads it into a Draft course with assignments and AI levels. | CompassAI | A tool |
| 3. The instructor checks each assignment's AI rule, confirms it, publishes the course, and shares the course code with students. | The instructor | A person: only they know their rules |
| Done when: the course is published and students have its course code | | |
| Gone wrong when: a course stays in Draft more than a week. Dylan checks the instructors' courses until Dec 9; nobody after. | | |

To replace a syllabus later, the instructor opens the course and uses Syllabus →
Upload new version. Checked assignments stay as they are; new ones come in as
Needs review.

# Keep It Growing

## 7. Users, buyer, and path
- Users: 3 student accounts and 2 instructor accounts. No stranger signed up
  between Nov 10 and Nov 30.
- Buyer: none yet. We drafted an ask to the Drake Institute for Teaching and
  Learning but didn't send it.
- Path: students use it free. In our September survey, 21 students said $11 a
  semester is the best price. It costs about $0.53 a month to run (model calls);
  Vercel and Supabase are on free plans.

## 8. What keeps bringing people in
- The channel that worked: none yet. No tagged link went out.
- Something useful people can find when they search for their problem: the
  landing page, with the teaser video. Nobody updates it after Dec 9.
- Where our users already gather: class GroupMes and Discords, and r/OSU. A
  post there about AI rules and COAM, with a `?ref=` tag, is the first thing to
  try. Nobody does it after Dec 9.

# The Next 90 Days

## 9. Targets for Mar 31, and our readout
| Step | Today | Mar 31 target |
|---|---|---|
| Top: strangers who sign up | 0 (Nov 10 to Nov 30) | None: paused after Dec 9 |
| Middle: students who save a course | 0 (Nov 17 to Nov 30) | None |
| Bottom (North Star): students with a Compass answer, last 30 days | 1 of 3 | None |
| Buyer | No ask sent | None |

Our readout: none after Dec 9. Whoever restarts it should set targets from these
values and send the four lines from results.md to their buyer each month.

## 10. Who's next, and first steps
Continuing after Dec 9: nobody. Dylan, Vishal and Nathan all stop.

Top three issues for whoever restarts it:
1. Get people to the site: post in student group chats with a `?ref=` tag, and
   send the Drake Institute ask.
2. Let OSU staff become instructors without our code (see results.md, section
   6).
3. Get OSU's privacy office to approve what we store, before real students use
   it.

First steps for whoever restarts it:
1. The database pauses after about a week with no use. Restore it from the
   Supabase dashboard; it takes a few minutes.
2. Push a small change, and check that it goes live.
3. Create a test account with `?ref=test`, ask Compass a question, and check
   that the answer quotes the syllabus.
