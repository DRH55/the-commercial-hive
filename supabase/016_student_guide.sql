-- ============================================================
-- PATCH 14: Student Guide
-- Run this in the Supabase SQL Editor now.
--
-- One table for all four tabs (notes, SQE advice, student tips, application
-- deadlines). Anyone can read it; only editors can add, change or remove.
-- ============================================================

create table guide_items (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('notes', 'sqe', 'tips', 'deadlines')),
  title text not null check (length(trim(title)) > 0),
  body text,
  link_url text check (link_url ~* '^https?://'),
  closes_on date,
  checked_on date,
  created_at timestamptz not null default now(),
  -- A deadline always has a closing date, the official page and the date it was checked.
  constraint guide_deadline_complete check (
    section <> 'deadlines' or (closes_on is not null and link_url is not null and checked_on is not null)
  ),
  constraint guide_text_required check (section = 'deadlines' or length(trim(coalesce(body, ''))) > 0)
);

alter table guide_items enable row level security;

grant select on guide_items to anon, authenticated;
grant insert, update, delete on guide_items to authenticated;

create policy "guide is public" on guide_items for select using (true);
create policy "editors add guide items" on guide_items for insert to authenticated
  with check (exists (select 1 from profiles where id = auth.uid() and site_role = 'editor'));
create policy "editors change guide items" on guide_items for update to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and site_role = 'editor'));
create policy "editors remove guide items" on guide_items for delete to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and site_role = 'editor'));
