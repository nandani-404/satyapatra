-- Supabase Storage Setup with Security Policies
-- This script sets up storage buckets and RLS policies for secure file management

-- Note: Storage buckets should be created via the Supabase Dashboard or API
-- The following are the bucket configurations that should be applied:

-- Bucket: documents
-- - Public: false
-- - File size limit: 10MB (10485760 bytes)
-- - Allowed MIME types: application/pdf, image/jpeg, image/png, image/jpg

-- Bucket: certificates  
-- - Public: false
-- - File size limit: 10MB (10485760 bytes)
-- - Allowed MIME types: application/pdf, image/jpeg, image/png, image/jpg

-- Bucket: profile-images
-- - Public: false (we'll use signed URLs for access)
-- - File size limit: 5MB (5242880 bytes)
-- - Allowed MIME types: image/jpeg, image/png, image/jpg

-- Bucket: institute-docs
-- - Public: false
-- - File size limit: 10MB (10485760 bytes)
-- - Allowed MIME types: application/pdf, image/jpeg, image/png, image/jpg

-- Create storage buckets programmatically (this may require service role permissions)
-- If this fails, create buckets manually in Supabase Dashboard
do $$
begin
  -- Try to create buckets, ignore if they already exist
  begin
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values 
      ('documents', 'documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'])
    on conflict (id) do nothing;
  exception when others then
    raise notice 'Could not create documents bucket: %', sqlerrm;
  end;
  
  begin
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values 
      ('certificates', 'certificates', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'])
    on conflict (id) do nothing;
  exception when others then
    raise notice 'Could not create certificates bucket: %', sqlerrm;
  end;
  
  begin
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values 
      ('profile-images', 'profile-images', false, 5242880, array['image/jpeg', 'image/png', 'image/jpg'])
    on conflict (id) do nothing;
  exception when others then
    raise notice 'Could not create profile-images bucket: %', sqlerrm;
  end;
  
  begin
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values 
      ('institute-docs', 'institute-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'])
    on conflict (id) do nothing;
  exception when others then
    raise notice 'Could not create institute-docs bucket: %', sqlerrm;
  end;
end $$;

-- Storage RLS Policies
-- Note: These policies may need to be created manually in Supabase Dashboard
-- if you don't have sufficient permissions to modify storage.objects

-- Enable RLS on storage.objects (if not already enabled)
-- alter table storage.objects enable row level security;

-- Storage policies will be managed through the application layer
-- using signed URLs and server-side validation for security

-- The following policies would be ideal but may require manual setup:

/*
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

-- Profile images bucket policies
create policy "Profile Images: Users can manage their own" on storage.objects
for all using (
  bucket_id = 'profile-images'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- Institute documents bucket policies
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
*/

-- Create helper function for file path generation
create or replace function generate_file_path(
  bucket_name text,
  user_id uuid,
  file_name text,
  entity_type text default null,
  entity_id uuid default null
)
returns text as $$
declare
  timestamp_str text;
  sanitized_name text;
  path_parts text[];
begin
  -- Generate timestamp for uniqueness
  timestamp_str := extract(epoch from now())::bigint::text;
  
  -- Sanitize filename
  sanitized_name := regexp_replace(file_name, '[^a-zA-Z0-9._-]', '_', 'g');
  
  -- Build path based on bucket and entity type
  case bucket_name
    when 'documents' then
      if entity_type = 'student' and entity_id is not null then
        path_parts := array[user_id::text, entity_id::text, timestamp_str || '_' || sanitized_name];
      else
        path_parts := array[user_id::text, timestamp_str || '_' || sanitized_name];
      end if;
    when 'certificates' then
      if entity_id is not null then
        path_parts := array['certificates', entity_id::text, timestamp_str || '_' || sanitized_name];
      else
        path_parts := array['certificates', user_id::text, timestamp_str || '_' || sanitized_name];
      end if;
    when 'profile-images' then
      path_parts := array[user_id::text, 'avatar_' || timestamp_str || '_' || sanitized_name];
    when 'institute-docs' then
      if entity_id is not null then
        path_parts := array[entity_id::text, timestamp_str || '_' || sanitized_name];
      else
        path_parts := array[user_id::text, timestamp_str || '_' || sanitized_name];
      end if;
    else
      path_parts := array[user_id::text, timestamp_str || '_' || sanitized_name];
  end case;
  
  return array_to_string(path_parts, '/');
end;
$$ language plpgsql security definer;

-- Create function to clean up orphaned files
create or replace function cleanup_orphaned_files()
returns void as $$
declare
  orphaned_file record;
begin
  -- Find files in storage that don't have corresponding metadata records
  for orphaned_file in
    select bucket_id, name, created_at
    from storage.objects so
    where not exists (
      select 1 from file_metadata fm 
      where fm.bucket_name = so.bucket_id 
      and fm.storage_path = so.name
    )
    and so.created_at < now() - interval '1 day' -- Only clean files older than 1 day
  loop
    -- Delete the orphaned file
    delete from storage.objects 
    where bucket_id = orphaned_file.bucket_id 
    and name = orphaned_file.name;
    
    -- Log the cleanup
    insert into enhanced_audit_logs (
      action, target_type, metadata, severity
    ) values (
      'FILE_DELETE', 'FILE', 
      jsonb_build_object(
        'reason', 'orphaned_cleanup',
        'bucket', orphaned_file.bucket_id,
        'path', orphaned_file.name,
        'created_at', orphaned_file.created_at
      ),
      'info'
    );
  end loop;
end;
$$ language plpgsql security definer;

-- Create function to validate file uploads
create or replace function validate_file_upload(
  bucket_name text,
  file_name text,
  file_size bigint,
  mime_type text
)
returns jsonb as $$
declare
  bucket_config record;
  max_size bigint;
  allowed_types text[];
  result jsonb := '{"valid": true, "errors": []}'::jsonb;
  errors text[] := array[]::text[];
begin
  -- Get bucket configuration
  select file_size_limit, allowed_mime_types
  into bucket_config
  from storage.buckets
  where id = bucket_name;
  
  if not found then
    errors := array_append(errors, 'Invalid bucket: ' || bucket_name);
  else
    max_size := bucket_config.file_size_limit;
    allowed_types := bucket_config.allowed_mime_types;
    
    -- Check file size
    if file_size > max_size then
      errors := array_append(errors, 'File size exceeds limit of ' || max_size || ' bytes');
    end if;
    
    -- Check MIME type
    if allowed_types is not null and not (mime_type = any(allowed_types)) then
      errors := array_append(errors, 'File type not allowed: ' || mime_type);
    end if;
    
    -- Check filename
    if length(file_name) > 255 then
      errors := array_append(errors, 'Filename too long (max 255 characters)');
    end if;
    
    if file_name ~ '[<>:"/\\|?*]' then
      errors := array_append(errors, 'Filename contains invalid characters');
    end if;
  end if;
  
  if array_length(errors, 1) > 0 then
    result := jsonb_build_object('valid', false, 'errors', errors);
  end if;
  
  return result;
end;
$$ language plpgsql security definer;

-- Note: Storage permissions are managed by Supabase
-- The following grants may not be necessary or may fail due to permissions:

-- grant usage on schema storage to authenticated;
-- grant select on storage.objects to authenticated;
-- grant select on storage.buckets to authenticated;

-- Create indexes for storage performance
create index if not exists idx_storage_objects_bucket_name on storage.objects(bucket_id, name);
create index if not exists idx_storage_objects_owner on storage.objects(owner);
create index if not exists idx_storage_objects_created_at on storage.objects(created_at);

-- Insert storage configuration into system_config
insert into system_config (config_key, config_value, description, is_public) values
  ('storage_buckets', '{"documents": {"max_size": 10485760, "types": ["application/pdf", "image/jpeg", "image/png"]}, "certificates": {"max_size": 10485760, "types": ["application/pdf", "image/jpeg", "image/png"]}, "profile-images": {"max_size": 5242880, "types": ["image/jpeg", "image/png"]}, "institute-docs": {"max_size": 10485760, "types": ["application/pdf", "image/jpeg", "image/png"]}}', 'Storage bucket configurations', true),
  ('file_cleanup_enabled', 'true', 'Enable automatic cleanup of orphaned files', false),
  ('file_cleanup_interval_hours', '24', 'Interval between file cleanup runs', false)
on conflict (config_key) do update set
  config_value = excluded.config_value,
  description = excluded.description;