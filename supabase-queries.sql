-- ==============================================================================
-- AYUKAM Digital - Supabase Media & Storage SQL Queries
-- Open this file and run it in: Supabase Dashboard -> SQL Editor -> New Query
--
-- Running the entire script safely:
--   1. Inserts any new images/videos from Storage ('media' bucket) into public.media
--      (skips duplicates and skips hidden folder placeholders).
--   2. Deletes any orphan rows from public.media whose files were deleted from Storage.
--   3. Displays the current active rows in public.media.
--
-- Note: Replace https://ppghcftuauqytvuluajl.supabase.co below only if you
-- switch to a different Supabase project.
-- ==============================================================================


-- ------------------------------------------------------------------------------
-- 1. SYNC / INSERT NEW IMAGES & VIDEOS FROM STORAGE BUCKET INTO public.media
-- ------------------------------------------------------------------------------
insert into public.media (
  title,
  description,
  url,
  public_id,
  media_type,
  category,
  featured
)
select
  -- Formats filename nicely: 'client-1/Sessions Monitoring.jpeg' -> 'Sessions Monitoring'
  initcap(
    trim(
      regexp_replace(
        regexp_replace(
          regexp_replace(o.name, '^.*/', ''),
          '\.[^.]+$',
          ''
        ),
        '[-_]+',
        ' ',
        'g'
      )
    )
  ) as title,

  'Client software asset synced from '
    || coalesce(
         substring(lower(o.name) from '(client-[0-9]+)'),
         case
           when position('/' in o.name) > 0 then lower(split_part(o.name, '/', 1))
           else 'client-1'
         end
       )
    || ' storage bucket' as description,

  -- Encodes spaces and reserved characters so URLs never fail with HTTP 400
  'https://ppghcftuauqytvuluajl.supabase.co/storage/v1/object/public/'
    || o.bucket_id
    || '/'
    || replace(
         replace(
           replace(
             replace(
               replace(
                 replace(o.name, '%', '%25'),
                 ' ', '%20'
               ),
               '#', '%23'
             ),
             '?', '%3F'
           ),
           '&', '%26'
         ),
         '+', '%2B'
       ) as url,

  o.name as public_id,

  case
    when coalesce(o.metadata->>'mimetype', '') ilike 'video/%'
      or o.name ~* '\.(mp4|webm|mov|m4v|ogg)$'
    then 'video'
    else 'image'
  end as media_type,

  -- Automatically assigns category from folder ('client-1', 'client-2', etc.)
  coalesce(
    substring(lower(o.name) from '(client-[0-9]+)'),
    case
      when position('/' in o.name) > 0 then lower(split_part(o.name, '/', 1))
      else 'client-1'
    end
  ) as category,

  false as featured

from storage.objects o
where o.bucket_id = 'media'
  and right(o.name, 1) <> '/'                             -- skip folder markers
  and regexp_replace(o.name, '^.*/', '') not like '.%'    -- skip .emptyFolderPlaceholder & hidden files
  and (
    coalesce(o.metadata->>'mimetype', '') ilike 'image/%'
    or coalesce(o.metadata->>'mimetype', '') ilike 'video/%'
    or o.name ~* '\.(jpe?g|png|webp|gif|svg|avif|mp4|webm|mov|m4v|ogg)$'
  )
  and not exists (
    select 1
    from public.media m
    where m.public_id = o.name
       or m.public_id = (o.bucket_id || '/' || o.name)
       or replace(replace(replace(replace(replace(replace(m.public_id, '%20', ' '), '%23', '#'), '%3F', '?'), '%26', '&'), '%2B', '+'), '%25', '%') = o.name
       or split_part(
            split_part(
              replace(replace(replace(replace(replace(replace(m.url, '%20', ' '), '%23', '#'), '%3F', '?'), '%26', '&'), '%2B', '+'), '%25', '%'),
              '/storage/v1/object/public/' || o.bucket_id || '/',
              2
            ),
            '?',
            1
          ) = o.name
  )
order by o.created_at asc, o.name asc;


-- ------------------------------------------------------------------------------
-- 2. CLEAN UP ORPHAN ROWS (Files already removed from Storage Bucket)
-- ------------------------------------------------------------------------------
delete from public.media m
where (
  (m.public_id <> '' and m.public_id not like 'http%' and position('/' in m.public_id) > 0)
  or m.url like '%/storage/v1/object/public/media/%'
)
and not exists (
  select 1
  from storage.objects o
  where o.bucket_id = 'media'
    and (
      m.public_id = o.name
      or m.public_id = (o.bucket_id || '/' || o.name)
      or replace(replace(replace(replace(replace(replace(m.public_id, '%20', ' '), '%23', '#'), '%3F', '?'), '%26', '&'), '%2B', '+'), '%25', '%') = o.name
      or split_part(
           split_part(
             replace(replace(replace(replace(replace(replace(m.url, '%20', ' '), '%23', '#'), '%3F', '?'), '%26', '&'), '%2B', '+'), '%25', '%'),
             '/storage/v1/object/public/' || o.bucket_id || '/',
             2
           ),
           '?',
           1
         ) = o.name
    )
);


-- ------------------------------------------------------------------------------
-- 3. VIEW ALL ACTIVE MEDIA ROWS (Verify titles, order & URLs)
-- ------------------------------------------------------------------------------
select
  id,
  category,
  media_type,
  title,
  public_id,
  url,
  created_at
from public.media
order by category asc, id asc;


-- ==============================================================================
-- OPTIONAL QUERIES (Remove /* and */ around a block to run it individually)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 4. [OPTIONAL] INSERT A SINGLE IMAGE OR VIDEO MANUALLY WITH CUSTOM TITLE
-- ------------------------------------------------------------------------------
/*
insert into public.media (
  title,
  description,
  url,
  public_id,
  media_type,
  category,
  featured
) values (
  'Chakreshwar Pool Slot & Pass Management',
  'Operational interface for member pass management and slot bookings.',
  'https://ppghcftuauqytvuluajl.supabase.co/storage/v1/object/public/media/client-1/YOUR_IMAGE_NAME.jpeg', -- use %20 for spaces
  'client-1/YOUR_IMAGE_NAME.jpeg',
  'image',    -- 'image' or 'video'
  'client-1', -- 'client-1', 'client-2', etc.
  false
);
*/


-- ------------------------------------------------------------------------------
-- 5. [OPTIONAL] RESET public.media AND RE-IMPORT FRESH FROM STORAGE (IDs 1, 2, 3...)
-- ------------------------------------------------------------------------------
/*
truncate table public.media restart identity;
-- After running TRUNCATE above, run Section 1 (Sync / Insert) again.
*/


-- ------------------------------------------------------------------------------
-- 6. [OPTIONAL] ENABLE HANDS-FREE AUTO-INSERT WHEN UPLOADING FILES TO STORAGE
--    (Skip this if you prefer inserting rows manually with custom titles;
--     note: using ?admin=true UI upload also inserts a row via the frontend.)
-- ------------------------------------------------------------------------------
/*
create schema if not exists private;

create or replace function private.handle_storage_object_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_folder text;
  v_basename text;
  v_title text;
  v_url text;
  v_media_type text;
begin
  if new.bucket_id <> 'media' then
    return new;
  end if;

  v_basename := regexp_replace(new.name, '^.*/', '');
  if right(new.name, 1) = '/' or v_basename like '.%' then
    return new;
  end if;

  if not (
    coalesce(new.metadata->>'mimetype', '') ilike 'image/%'
    or coalesce(new.metadata->>'mimetype', '') ilike 'video/%'
    or new.name ~* '\.(jpe?g|png|webp|gif|svg|avif|mp4|webm|mov|m4v|ogg)$'
  ) then
    return new;
  end if;

  v_folder := coalesce(
    substring(lower(new.name) from '(client-[0-9]+)'),
    case
      when position('/' in new.name) > 0 then lower(split_part(new.name, '/', 1))
      else 'client-1'
    end
  );

  v_title := initcap(
    trim(
      regexp_replace(
        regexp_replace(v_basename, '\.[^.]+$', ''),
        '[-_]+',
        ' ',
        'g'
      )
    )
  );

  v_url := 'https://ppghcftuauqytvuluajl.supabase.co/storage/v1/object/public/'
    || new.bucket_id
    || '/'
    || replace(replace(replace(replace(replace(replace(new.name, '%', '%25'), ' ', '%20'), '#', '%23'), '?', '%3F'), '&', '%26'), '+', '%2B');

  v_media_type := case
    when coalesce(new.metadata->>'mimetype', '') ilike 'video/%'
      or new.name ~* '\.(mp4|webm|mov|m4v|ogg)$'
    then 'video'
    else 'image'
  end;

  insert into public.media (title, description, url, public_id, media_type, category, featured)
  select
    v_title,
    'Client software asset uploaded to ' || v_folder || ' storage bucket',
    v_url,
    new.name,
    v_media_type,
    v_folder,
    false
  where not exists (
    select 1
    from public.media m
    where m.public_id = new.name
       or split_part(
            split_part(
              replace(replace(replace(replace(replace(replace(m.url, '%20', ' '), '%23', '#'), '%3F', '?'), '%26', '&'), '%2B', '+'), '%25', '%'),
              '/storage/v1/object/public/' || new.bucket_id || '/',
              2
            ),
            '?',
            1
          ) = new.name
  );

  return new;
end;
$$;

drop trigger if exists on_storage_object_created on storage.objects;

create trigger on_storage_object_created
  after insert on storage.objects
  for each row
  execute function private.handle_storage_object_created();
*/


-- ------------------------------------------------------------------------------
-- 7. [OPTIONAL] INSPECT RAW STORAGE FILES & CLIENT REVIEWS
-- ------------------------------------------------------------------------------
/*
select
  name as storage_path,
  metadata->>'mimetype' as mime_type,
  (metadata->>'size')::bigint as size_bytes,
  created_at
from storage.objects
where bucket_id = 'media'
order by created_at asc;

select id, name, stars, review, verified, created_at
from public.reviews
order by created_at desc;
*/
