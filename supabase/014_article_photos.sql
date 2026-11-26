-- ============================================================
-- PATCH 12: Optional photo on articles
-- Run this in the Supabase SQL Editor now.
--
-- Adds a photo address and credit to articles, and a storage bucket for the
-- photos. The site shrinks every picture to a small JPEG before upload, and
-- the bucket refuses anything else. Files sit in the article author's folder.
-- ============================================================

alter table articles add column image_url text;
alter table articles add column image_credit text;

-- An article may only point at a photo held in this site's storage, in its author's folder.
alter table articles add constraint articles_image_url_is_ours check (
  image_url is null or image_url ~ (
    '^https://tnsvcsnyjosiieqqngjt\.supabase\.co/storage/v1/object/public/article-images/'
    || author_id::text || '/[A-Za-z0-9_-]+\.jpg$'
  )
);
alter table articles add constraint articles_image_credit_length check (char_length(image_credit) <= 200);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('article-images', 'article-images', true, 2097152, array['image/jpeg']);

-- Members manage their own folder; editors can manage anyone's.
create policy "article photos: see own or editor" on storage.objects for select to authenticated
  using (bucket_id = 'article-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles where id = auth.uid() and site_role = 'editor')
  ));

create policy "article photos: add own or editor" on storage.objects for insert to authenticated
  with check (bucket_id = 'article-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles where id = auth.uid() and site_role = 'editor')
  ));

create policy "article photos: remove own or editor" on storage.objects for delete to authenticated
  using (bucket_id = 'article-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles where id = auth.uid() and site_role = 'editor')
  ));
