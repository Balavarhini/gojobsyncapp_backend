-- Run in the Supabase SQL Editor after creating the resumes and avatars buckets.
-- The Expo app uses a custom candidate JWT, not Supabase Auth, so it uploads
-- through the backend. The backend verifies the candidate and fixes the folder
-- to that candidate's database ID before using its server-only service key.

alter table storage.objects enable row level security;

drop policy if exists "candidate storage folder guard" on storage.objects;
create policy "candidate storage folder guard"
on storage.objects as restrictive
for all to authenticated
using (
  bucket_id not in ('resumes', 'avatars')
  or (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id not in ('resumes', 'avatars')
  or (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "candidate can read own resumes" on storage.objects;
create policy "candidate can read own resumes"
on storage.objects for select to authenticated
using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "candidate can upload own assets" on storage.objects;
create policy "candidate can upload own assets"
on storage.objects for insert to authenticated
with check (
  bucket_id in ('resumes', 'avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "candidate can replace own assets" on storage.objects;
create policy "candidate can replace own assets"
on storage.objects for update to authenticated
using (
  bucket_id in ('resumes', 'avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id in ('resumes', 'avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "candidate can delete own assets" on storage.objects;
create policy "candidate can delete own assets"
on storage.objects for delete to authenticated
using (
  bucket_id in ('resumes', 'avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "public can view avatars" on storage.objects;
create policy "public can view avatars"
on storage.objects for select to anon, authenticated
using (bucket_id = 'avatars');
