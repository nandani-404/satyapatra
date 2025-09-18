-- Storage RLS Policies for Supabase Storage
-- Run this script manually in Supabase SQL Editor if storage policies are needed
-- Note: You may need to be a project owner to create storage policies

-- Enable RLS on storage.objects (if not already enabled)
alter table storage.objects enable row level security;

-- Documents bucket policies
create policy "Documents: Admin full access" on storage.objects
for all using (
  bucket_id = 'documents' 
  and (auth.jwt() ->> 'role') = 'ADMIN'
);

create policy "Documents: Users can upload their own files" on storage.objects
for insert with check (
  bucket_id = 'documents'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "Documents: Users can view their own files" on storage.objects
for select using (
  bucket_id = 'documents'
  and (
    (auth.jwt() ->> 'role') = 'ADMIN'
    or auth.uid()::text = (storage.foldername(name))[1]
    or (
      -- Institute can access their students' files
      (auth.jwt() ->> 'role') = 'INSTITUTE'
      and exists (
        select 1 from students s
        join institutes i on s.institute_id = i.id
        where i.owner_user_id = auth.uid()
        and s.id::text = (storage.foldername(name))[2]
      )
    )
  )
);

create policy "Documents: Users can update their own files" on storage.objects
for update using (
  bucket_id = 'documents'
  and (
    (auth.jwt() ->> 'role') = 'ADMIN'
    or auth.uid()::text = (storage.foldername(name))[1]
  )
);

create policy "Documents: Users can delete their own files" on storage.objects
for delete using (
  bucket_id = 'documents'
  and (
    (auth.jwt() ->> 'role') = 'ADMIN'
    or auth.uid()::text = (storage.foldername(name))[1]
  )
);

-- Certificates bucket policies (more restrictive)
create policy "Certificates: Admin full access" on storage.objects
for all using (
  bucket_id = 'certificates' 
  and (auth.jwt() ->> 'role') = 'ADMIN'
);

create policy "Certificates: Institute can upload for their students" on storage.objects
for insert with check (
  bucket_id = 'certificates'
  and (auth.jwt() ->> 'role') = 'INSTITUTE'
  and exists (
    select 1 from students s
    join institutes i on s.institute_id = i.id
    where i.owner_user_id = auth.uid()
    and s.id::text = (storage.foldername(name))[2]
  )
);

create policy "Certificates: View access based on role" on storage.objects
for select using (
  bucket_id = 'certificates'
  and (
    (auth.jwt() ->> 'role') = 'ADMIN'
    or (
      -- Institute can view their students' certificates
      (auth.jwt() ->> 'role') = 'INSTITUTE'
      and exists (
        select 1 from students s
        join institutes i on s.institute_id = i.id
        where i.owner_user_id = auth.uid()
        and s.id::text = (storage.foldername(name))[2]
      )
    )
    or (
      -- Student can view their own certificates
      (auth.jwt() ->> 'role') = 'STUDENT'
      and (auth.jwt() ->> 'student_id') = (storage.foldername(name))[2]
    )
  )
);

-- Profile images bucket policies
create policy "Profile Images: Admin full access" on storage.objects
for all using (
  bucket_id = 'profile-images' 
  and (auth.jwt() ->> 'role') = 'ADMIN'
);

create policy "Profile Images: Users can manage their own" on storage.objects
for all using (
  bucket_id = 'profile-images'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- Institute documents bucket policies
create policy "Institute Docs: Admin full access" on storage.objects
for all using (
  bucket_id = 'institute-docs' 
  and (auth.jwt() ->> 'role') = 'ADMIN'
);

create policy "Institute Docs: Institute owners can manage" on storage.objects
for all using (
  bucket_id = 'institute-docs'
  and (
    (auth.jwt() ->> 'role') = 'ADMIN'
    or (
      (auth.jwt() ->> 'role') = 'INSTITUTE'
      and exists (
        select 1 from institutes i
        where i.owner_user_id = auth.uid()
        and i.id::text = (storage.foldername(name))[1]
      )
    )
  )
);