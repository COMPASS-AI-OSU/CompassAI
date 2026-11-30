# CompassAI: Results Readout, Mon, Nov 30

Rows tagged test are left out of every number, and so are instructor accounts
and accounts we used for testing. Tracking started Tue, Nov 10.

## Four lines anyone can read first
- What we planned: get strangers from visiting to signing up and getting their
  first Compass answer. We tested whether a COAM headline gets more visitors to
  sign up.
- What happened: We missed. 9 visitors came Nov 17 to Nov 24, and 0 signed up.
  In the test (Nov 16 to Nov 30), 0 of 6 visitors who saw version A signed up,
  and 0 of 6 who saw version B signed up. North Star: 1 student got a Compass
  answer (Oct 31 to Nov 30).
- What we learned: The product works end to end for under $1 a month. Reach was
  the bottleneck: our post, emails and buyer ask never went out, so almost
  nobody came.
- What we need next: a team decision by Wed, Dec 9, to shut CompassAI down
  (archive the repo, delete user data) or hand it to an OSU office or a future
  team.

## 1. Sprint 5 goal: missed
- Goal, as we wrote it: get strangers from visiting to signing up and getting
  their first Compass answer. Experiment merged by Wed, Nov 18. After Nov 23,
  fixes only.
- Result: 0 of 9 visitors signed up (Nov 17 to Nov 24), so 0 strangers got a
  first answer.
- Finished in Sprint 5: the COAM headline experiment (#57), the teaser video on
  the landing page (#61), a row saved each time a student saves a course (#64),
  and instructors can view and replace a course's syllabus (#7). The first
  community post (#59) wasn't done.

## 2. The experiment: missed
- Goal, written before it went live: at least 3 of the first 30 visitors who
  see version B sign up, by Mon, Nov 30.
- Version A, "Students ask. The syllabus answers.": 0 of 6 visitors signed up
  (Nov 16 to Nov 30).
- Version B, "Don't guess your way into a COAM case.": 0 of 6 visitors signed
  up (Nov 16 to Nov 30).
- What we read from it, as a signal, not proof: nothing about the headlines.
  Version B reached 6 visitors, not 30, so the test can't tell the two apart.
- What we do now: keep version A, the original, if anyone restarts CompassAI,
  and get people to the page before testing headlines again.

## 3. The channel test, by tag (closed Tue, Nov 24)
- No tagged link went out. The first community post (#59) was never posted, so
  0 visits came in under any tag. All 41 visits since Nov 10 were untagged.
- [ASK THE TEAM: were any drip emails or outreach messages sent, and to how
  many people? Write each as: tag, sent, replied, signed up, reached a Compass
  answer.]
- What worked, and what hasn't yet: no channel was tested, so we don't know yet.

## 4. Key results
| Key result | Tue, Nov 17 | Mon, Nov 30 | Dec 2 target |
|---|---|---|---|
| Top: visitors, and strangers who sign up (last 30 days) | 34 visitors, 1 sign-up* | 41 visitors, 0 sign-ups (Nov 10 to Nov 30) | at least 5 sign-ups |
| Middle: students who save a course | Not tracked yet | 0 (Nov 17 to Nov 30) | not set |
| Bottom (North Star): students who got a Compass answer about their own assignment, last 30 days | 2 of 4 student accounts* | 1 of 3 student accounts (Oct 31 to Nov 30) | 6 |
| Buyer: the Drake Institute agrees to a call | Not asked | Ask not sent | A call by Nov 24 |

\*We counted Nov 17 numbers in class that day (there's no Nov 18 count). The
one sign-up was later used for testing with `?ref=test`, so it was most likely
ours; with it left out, Nov 17 had 0 stranger sign-ups. The one student in the
Nov 30 North Star may be a team member's student account too.

Target history: we didn't change any target.

## 5. Their words
- [ASK THE TEAM: did the calls with our two most active students happen? Write
  what each said, by role (for example "A student who signed up Nov 10"), in
  their exact words.]
- 21 students in our September survey: $10.50 to $20 a semester is an
  acceptable price, and $11 is the best price.

## 6. Our bottleneck
Instructors setting up courses. Today our team hands out the instructor code by
hand, and each instructor has to confirm every assignment's AI rule before
students see it. Ten times as many instructors would mean ten times as many
codes to send and courses waiting in Draft. Next we'd let anyone with an OSU
staff email become an instructor without our code: $0 in tools, a few hours of
building. Reading a syllabus costs about $0.004 a PDF. The setup process, with
the one step that still needs a person, is in HANDOFF.md.

## 7. Open questions
- Will strangers sign up at all? In three weeks nobody outside the team did, but
  almost nobody was asked to.
- Who pays? Students said $11 a semester in a survey, but nobody has been asked
  to pay, and no OSU office has been asked.
- Does the COAM message work? The test never got enough visitors to tell.
- Data: we store OSU emails, password hashes (held by Supabase), optional first
  names, students' questions and answers, and syllabus PDFs. If CompassAI keeps
  running, OSU's privacy office should approve that. If it stops, we delete it.
