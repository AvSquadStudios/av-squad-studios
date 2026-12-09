-- AV Squad Studios: author profile foundation
-- Run this script in Supabase SQL Editor for the project wfgninxsddqbdjfyugxf.
-- A profile is created automatically after email signup. Users can only read/update their own profile.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Authors can read own profile" on public.profiles;
create policy "Authors can read own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Authors can update own profile" on public.profiles;
create policy "Authors can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_profile_updated_at();


-- Author reviews and video testimonials
alter table public.profiles
  add column if not exists role text not null default 'author'
  check (role in ('author','admin'));

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  service text not null,
  rating integer not null check (rating between 1 and 5),
  review_text text check (review_text is null or char_length(review_text) <= 2000),
  video_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  constraint review_has_content check (
    (review_text is not null and char_length(trim(review_text)) > 0) or video_path is not null
  )
);
create index if not exists reviews_status_created_idx on public.reviews(status, created_at desc);
create index if not exists reviews_author_created_idx on public.reviews(author_id, created_at desc);
alter table public.reviews enable row level security;

drop policy if exists "Authors can submit their own reviews" on public.reviews;
create policy "Authors can submit their own reviews"
  on public.reviews for insert to authenticated
  with check (auth.uid() = author_id and status = 'pending');

drop policy if exists "Authors can read own reviews and public approved reviews" on public.reviews;
create policy "Authors can read own reviews and public approved reviews"
  on public.reviews for select to anon, authenticated
  using (
    status = 'approved'
    or auth.uid() = author_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "Admins can moderate reviews" on public.reviews;
create policy "Admins can moderate reviews"
  on public.reviews for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-videos', 'review-videos', false, 104857600, array['video/mp4','video/quicktime','video/webm'])
on conflict (id) do update set
  public = false,
  file_size_limit = 104857600,
  allowed_mime_types = array['video/mp4','video/quicktime','video/webm'];

drop policy if exists "Authors upload their own review videos" on storage.objects;
create policy "Authors upload their own review videos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'review-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins can manage review videos" on storage.objects;
create policy "Admins can manage review videos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'review-videos'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );


-- Prevent authors from changing their own role through the profile update policy.
-- Admin role assignments should be made by the project owner in the Supabase SQL Editor.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;


drop policy if exists "Authors and admins can read permitted review videos" on storage.objects;
create policy "Authors and admins can read permitted review videos"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'review-videos'
    and exists (
      select 1 from public.reviews r
      where r.video_path = name
        and (
          r.status = 'approved'
          or r.author_id = auth.uid()
          or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
        )
    )
  );

drop policy if exists "Authors can delete their own review videos" on storage.objects;
create policy "Authors can delete their own review videos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'review-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
