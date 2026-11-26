-- ============================================================
-- PATCH 13: New articles must go through review
-- Run this in the Supabase SQL Editor now.
--
-- The old rule only checked that you were submitting as yourself, so someone
-- could skip the site and insert an article already marked "published".
-- Every new article must now arrive as pending. Publishing stays an editor-only
-- update (existing "editors update articles" rule).
-- ============================================================

drop policy "signed in users submit articles" on articles;
create policy "signed in users submit articles" on articles for insert
  with check (auth.uid() = author_id and status = 'pending' and published_at is null);
