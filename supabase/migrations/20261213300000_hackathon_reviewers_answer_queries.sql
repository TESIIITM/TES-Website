-- Hackathon queries: team reviewers read and answer them as well as admins, and each
-- reply records who wrote it. Staff see that name; students only ever see "Team TES".
-- Additive: one new column and new policies. Deleting a query stays admin-only.

alter table public.hackathon_question_messages
  add column replier_name text check (char_length(replier_name) between 1 and 120);

create policy "Reviewers read hackathon questions" on public.hackathon_questions
  for select to authenticated
  using ((select public.is_reviewer()));
-- To mark a question answered, closed or open again.
create policy "Reviewers update hackathon questions" on public.hackathon_questions
  for update to authenticated
  using ((select public.is_reviewer())) with check ((select public.is_reviewer()));

create policy "Reviewers read hackathon question messages" on public.hackathon_question_messages
  for select to authenticated
  using ((select public.is_reviewer()));
create policy "Reviewers reply to hackathon questions" on public.hackathon_question_messages
  for insert to authenticated
  with check ((select public.is_reviewer()) and author = 'admin');
create policy "Reviewers record reply emails" on public.hackathon_question_messages
  for update to authenticated
  using ((select public.is_reviewer()) and author = 'admin') with check ((select public.is_reviewer()) and author = 'admin');
