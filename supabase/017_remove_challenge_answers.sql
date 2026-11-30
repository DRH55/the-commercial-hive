-- ============================================================
-- PATCH 17: Let editors remove challenge answers
-- Answers are now shown on the site, so editors need to be able to
-- take down anything offensive or off-topic, as they can with replies.
-- ============================================================

create policy "editors delete challenge responses" on challenge_responses for delete
  using (exists (select 1 from profiles where id = auth.uid() and site_role = 'editor'));
