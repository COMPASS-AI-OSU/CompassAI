-- AI ideas for professors: suggestions for using AI in each assignment, one new AI assignment,
-- and updated syllabus sections (see docs/ai-ideas.md).
--
-- One row per course holds the saved ideas as JSON. Only the course's own instructor can read
-- or change it (roles table: "Edit rules / syllabus: own only"). Students and logged-out
-- visitors get nothing.

create table if not exists public.course_ai_ideas (
  course_id uuid primary key references public.courses (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ideas jsonb not null check (jsonb_typeof(ideas) = 'object' and octet_length(ideas::text) <= 300000),
  model text check (char_length(model) <= 80),
  prompt_version text check (char_length(prompt_version) <= 20),
  generated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.course_ai_ideas enable row level security;

create policy "Instructors can read ideas for their own courses"
  on public.course_ai_ideas for select
  to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_instructor()));

create policy "Instructors can save ideas for their own courses"
  on public.course_ai_ideas for insert
  to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_instructor()) and public.owns_course(course_id));

create policy "Instructors can change ideas for their own courses"
  on public.course_ai_ideas for update
  to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_instructor()))
  with check (owner_id = (select auth.uid()) and public.owns_course(course_id));

create policy "Instructors can delete ideas for their own courses"
  on public.course_ai_ideas for delete
  to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_instructor()));

-- No policy allows anon, so logged-out visitors get no rows and can't change anything.
revoke all on table public.course_ai_ideas from anon;
