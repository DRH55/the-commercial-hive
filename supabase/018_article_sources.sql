-- ============================================================
-- PATCH 18: Optional sources on articles
-- Run this in the Supabase SQL Editor now.
--
-- A list of sources shown at the bottom of an article. Each entry is
-- {"title": "...", "url": "..."} and the link is optional. Existing
-- articles get an empty list.
-- ============================================================

alter table articles add column sources jsonb not null default '[]'::jsonb;

alter table articles add constraint articles_sources_shape check (
  jsonb_typeof(sources) = 'array'
  and jsonb_array_length(sources) <= 10
  and octet_length(sources::text) <= 6000
);
