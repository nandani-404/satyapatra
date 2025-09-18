-- SatyaPatra Academia Database Setup Script
-- Generated on 2025-09-16T19:14:04.718Z
-- Run this script in your Supabase SQL Editor

-- Enable necessary extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";


-- ============================================================================
-- 001_schema.sql
-- ============================================================================

-- Supabase schema, enums, tables, indexes, and RLS policies
-- Run in Supabase SQL editor or via CLI. Uses auth.uid() for RLS.

-- Enums
create type user_role as enum ('ADMIN','INSTITUTE','STUDENT');
create type user_status as enum ('ACTIVE','INACTIVE','PENDING_APPROVAL');
create type student_status as enum ('ACTIVE','INACTIVE');
create type audit_action as enum (
  'LOGIN','LOGOUT','CREATE_INSTITUTE','APPROVE_INSTITUTE','REJECT_INSTITUTE',
  'CREATE_STUDENT','UPDATE_ROLE','DEACTIVATE_USER','PASSWORD_RESET'
);
create type audit_target as enum ('USER','INSTITUTE','STUDENT');

-- Tables
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text,
  role user_role not null,
  status user_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists institutes (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references users(id) on delete cascade,
  name text not null,
  code text not null unique,
  address text,
  contact_email text,
  contact_phone text,
  approved_by_admin boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references institutes(id) on delete cascade,
  student_identifier text not null,
  full_name text not null,
  email text,
  password_hash text not null,
  status student_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institute_id, student_identifier)
);

create table if not exists refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id) on delete set null,
  action audit_action not null,
  target_type audit_target not null,
  target_id uuid,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_refresh_tokens_user on refresh_tokens(user_id);
create index if not exists idx_audit_logs_actor on audit_logs(actor_user_id);

-- Helper function to update updated_at
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists users_set_updated_at on users;
create trigger users_set_updated_at before update on users for each row execute function set_updated_at();

drop trigger if exists institutes_set_updated_at on institutes;
create trigger institutes_set_updated_at before update on institutes for each row execute function set_updated_at();

drop trigger if exists students_set_updated_at on students;
create trigger students_set_updated_at before update on students for each row execute function set_updated_at();

-- RLS enablement
alter table users enable row level security;
alter table institutes enable row level security;
alter table students enable row level security;
alter table refresh_tokens enable row level security;
alter table audit_logs enable row level security;

-- Simplified role helpers using JWT claims
-- Expect JWT with role and optional institute_id, student_id

-- Policies: users
drop policy if exists users_select_self on users;
create policy users_select_self on users
for select
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or id::text = (auth.jwt() ->> 'sub')
);

drop policy if exists users_update_self on users;
create policy users_update_self on users
for update
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or id::text = (auth.jwt() ->> 'sub')
)
with check (
  true
);

drop policy if exists users_insert_server_only on users;
create policy users_insert_server_only on users
for insert
with check (
  (auth.jwt() ->> 'is_service') = 'true'
);

-- Policies: institutes
drop policy if exists institutes_select_owner_or_admin on institutes;
create policy institutes_select_owner_or_admin on institutes
for select
using (
  (auth.jwt() ->> 'role') = 'ADMIN' or owner_user_id::text = (auth.jwt() ->> 'sub')
);

drop policy if exists institutes_update_owner_preapprove_or_admin on institutes;
create policy institutes_update_owner_preapprove_or_admin on institutes
for update
using (
  (auth.jwt() ->> 'role') = 'ADMIN' or owner_user_id::text = (auth.jwt() ->> 'sub')
)
with check (
  (auth.jwt() ->> 'role') = 'ADMIN' or (owner_user_id::text = (auth.jwt() ->> 'sub') and approved_by_admin = false)
);

drop policy if exists institutes_insert_server_only on institutes;
create policy institutes_insert_server_only on institutes
for insert
with check ((auth.jwt() ->> 'is_service') = 'true');

-- Policies: students
drop policy if exists students_select_scoped on students;
create policy students_select_scoped on students
for select
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or (
    (auth.jwt() ->> 'role') = 'INSTITUTE' and exists (
      select 1 from institutes i where i.id = students.institute_id and i.owner_user_id::text = (auth.jwt() ->> 'sub')
    )
  )
  or (
    (auth.jwt() ->> 'role') = 'STUDENT' and students.id::text = (auth.jwt() ->> 'student_id')
  )
);

drop policy if exists students_cud_institute_or_admin on students;
create policy students_cud_institute_or_admin on students
for all
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or (
    (auth.jwt() ->> 'role') = 'INSTITUTE' and exists (
      select 1 from institutes i where i.id = students.institute_id and i.owner_user_id::text = (auth.jwt() ->> 'sub')
    )
  )
)
with check (
  (auth.jwt() ->> 'role') in ('ADMIN','INSTITUTE')
);

-- Policies: refresh_tokens and audit_logs (admin only; inserts by server token)
drop policy if exists refresh_tokens_admin_read on refresh_tokens;
create policy refresh_tokens_admin_read on refresh_tokens for select using ((auth.jwt() ->> 'role') = 'ADMIN');

drop policy if exists refresh_tokens_insert_server_only on refresh_tokens;
create policy refresh_tokens_insert_server_only on refresh_tokens for insert with check ((auth.jwt() ->> 'is_service') = 'true');

drop policy if exists refresh_tokens_update_server_only on refresh_tokens;
create policy refresh_tokens_update_server_only on refresh_tokens for update using ((auth.jwt() ->> 'is_service') = 'true') with check ((auth.jwt() ->> 'is_service') = 'true');

drop policy if exists audit_logs_admin_read on audit_logs;
create policy audit_logs_admin_read on audit_logs for select using ((auth.jwt() ->> 'role') = 'ADMIN');

drop policy if exists audit_logs_insert_server_only on audit_logs;
create policy audit_logs_insert_server_only on audit_logs for insert with check ((auth.jwt() ->> 'is_service') = 'true');





-- ============================================================================
-- 002_enhanced_schema.sql
-- ============================================================================

-- Enhanced Database Schema for Dynamic Platform Enhancement
-- File metadata, enhanced audit logging, and storage setup

-- Additional enums for enhanced functionality
create type file_access_level as enum ('PUBLIC', 'PRIVATE', 'RESTRICTED');
create type document_type as enum ('CERTIFICATE', 'TRANSCRIPT', 'ID_PROOF', 'PROFILE_IMAGE', 'INSTITUTE_DOCUMENT', 'OTHER');
create type verification_status as enum ('PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED');

-- Enhanced audit actions
alter type audit_action add value if not exists 'FILE_UPLOAD';
alter type audit_action add value if not exists 'FILE_DELETE';
alter type audit_action add value if not exists 'FILE_ACCESS';
alter type audit_action add value if not exists 'BULK_OPERATION';
alter type audit_action add value if not exists 'CREDENTIAL_GENERATE';
alter type audit_action add value if not exists 'VERIFICATION_REQUEST';
alter type audit_action add value if not exists 'SYSTEM_CONFIG';

-- Enhanced audit targets
alter type audit_target add value if not exists 'FILE';
alter type audit_target add value if not exists 'VERIFICATION';
alter type audit_target add value if not exists 'SYSTEM';

-- File metadata table for Supabase Storage integration
create table if not exists file_metadata (
  id uuid primary key default gen_random_uuid(),
  original_name text not null,
  storage_path text not null unique, -- Path in Supabase Storage
  bucket_name text not null default 'documents',
  mime_type text not null,
  file_size bigint not null,
  checksum text, -- For integrity verification
  document_type document_type not null default 'OTHER',
  access_level file_access_level not null default 'PRIVATE',
  uploaded_by uuid not null references users(id) on delete cascade,
  related_entity_type text, -- 'user', 'institute', 'student', 'verification'
  related_entity_id uuid,
  metadata jsonb default '{}', -- Additional metadata like image dimensions, etc.
  virus_scan_status text default 'pending', -- 'pending', 'clean', 'infected'
  virus_scan_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enhanced audit logs with more detailed tracking
create table if not exists enhanced_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id) on delete set null,
  actor_role user_role,
  actor_email text, -- Store email for historical reference
  action audit_action not null,
  target_type audit_target not null,
  target_id uuid,
  target_name text, -- Human readable target name
  old_values jsonb, -- Previous state for updates
  new_values jsonb, -- New state for updates
  metadata jsonb default '{}',
  ip_address inet,
  user_agent text,
  session_id text,
  request_id text, -- For request correlation
  severity text default 'info', -- 'info', 'warning', 'error', 'critical'
  success boolean default true,
  error_message text,
  created_at timestamptz not null default now()
);

-- User profiles table for extended user information
create table if not exists user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade unique,
  full_name text,
  phone text,
  avatar_file_id uuid references file_metadata(id) on delete set null,
  preferences jsonb default '{}',
  last_login_at timestamptz,
  last_login_ip inet,
  failed_login_attempts integer default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Institute documents for approval process
create table if not exists institute_documents (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references institutes(id) on delete cascade,
  file_id uuid not null references file_metadata(id) on delete cascade,
  document_type text not null, -- 'registration_certificate', 'accreditation', 'authorization'
  verification_status verification_status default 'PENDING',
  verified_by uuid references users(id) on delete set null,
  verified_at timestamptz,
  verification_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Student documents for certificate management
create table if not exists student_documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  file_id uuid not null references file_metadata(id) on delete cascade,
  document_type text not null, -- 'certificate', 'transcript', 'id_proof'
  verification_status verification_status default 'PENDING',
  verified_by uuid references users(id) on delete set null,
  verified_at timestamptz,
  verification_notes text,
  blockchain_hash text, -- For blockchain integration
  blockchain_tx_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Verification requests tracking
create table if not exists verification_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  document_id uuid not null references student_documents(id) on delete cascade,
  requested_by uuid references users(id) on delete set null,
  requester_email text,
  requester_organization text,
  verification_code text unique not null, -- Public verification code
  status verification_status default 'PENDING',
  expires_at timestamptz,
  verified_at timestamptz,
  verification_result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- System configuration for dynamic settings
create table if not exists system_config (
  id uuid primary key default gen_random_uuid(),
  config_key text not null unique,
  config_value jsonb not null,
  description text,
  is_public boolean default false, -- Whether config can be read by non-admins
  updated_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Notification queue for automated notifications
create table if not exists notification_queue (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  recipient_user_id uuid references users(id) on delete set null,
  notification_type text not null, -- 'registration_confirmation', 'approval_status', etc.
  subject text not null,
  body_text text not null,
  body_html text,
  template_data jsonb default '{}',
  priority integer default 5, -- 1 (highest) to 10 (lowest)
  status text default 'pending', -- 'pending', 'sent', 'failed', 'cancelled'
  attempts integer default 0,
  max_attempts integer default 3,
  scheduled_for timestamptz default now(),
  sent_at timestamptz,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for performance
create index if not exists idx_file_metadata_uploaded_by on file_metadata(uploaded_by);
create index if not exists idx_file_metadata_related_entity on file_metadata(related_entity_type, related_entity_id);
create index if not exists idx_file_metadata_bucket_path on file_metadata(bucket_name, storage_path);
create index if not exists idx_file_metadata_document_type on file_metadata(document_type);

create index if not exists idx_enhanced_audit_logs_actor on enhanced_audit_logs(actor_user_id);
create index if not exists idx_enhanced_audit_logs_target on enhanced_audit_logs(target_type, target_id);
create index if not exists idx_enhanced_audit_logs_action on enhanced_audit_logs(action);
create index if not exists idx_enhanced_audit_logs_created_at on enhanced_audit_logs(created_at desc);
create index if not exists idx_enhanced_audit_logs_session on enhanced_audit_logs(session_id);

create index if not exists idx_user_profiles_user_id on user_profiles(user_id);
create index if not exists idx_user_profiles_last_login on user_profiles(last_login_at desc);

create index if not exists idx_institute_documents_institute on institute_documents(institute_id);
create index if not exists idx_institute_documents_status on institute_documents(verification_status);

create index if not exists idx_student_documents_student on student_documents(student_id);
create index if not exists idx_student_documents_status on student_documents(verification_status);

create index if not exists idx_verification_requests_code on verification_requests(verification_code);
create index if not exists idx_verification_requests_student on verification_requests(student_id);
create index if not exists idx_verification_requests_status on verification_requests(status);

create index if not exists idx_system_config_key on system_config(config_key);
create index if not exists idx_system_config_public on system_config(is_public) where is_public = true;

create index if not exists idx_notification_queue_status on notification_queue(status);
create index if not exists idx_notification_queue_scheduled on notification_queue(scheduled_for) where status = 'pending';
create index if not exists idx_notification_queue_recipient on notification_queue(recipient_user_id);

-- Updated triggers for new tables
drop trigger if exists file_metadata_set_updated_at on file_metadata;
create trigger file_metadata_set_updated_at before update on file_metadata for each row execute function set_updated_at();

drop trigger if exists user_profiles_set_updated_at on user_profiles;
create trigger user_profiles_set_updated_at before update on user_profiles for each row execute function set_updated_at();

drop trigger if exists institute_documents_set_updated_at on institute_documents;
create trigger institute_documents_set_updated_at before update on institute_documents for each row execute function set_updated_at();

drop trigger if exists student_documents_set_updated_at on student_documents;
create trigger student_documents_set_updated_at before update on student_documents for each row execute function set_updated_at();

drop trigger if exists verification_requests_set_updated_at on verification_requests;
create trigger verification_requests_set_updated_at before update on verification_requests for each row execute function set_updated_at();

drop trigger if exists system_config_set_updated_at on system_config;
create trigger system_config_set_updated_at before update on system_config for each row execute function set_updated_at();

drop trigger if exists notification_queue_set_updated_at on notification_queue;
create trigger notification_queue_set_updated_at before update on notification_queue for each row execute function set_updated_at();

-- Enhanced audit logging trigger function
create or replace function log_enhanced_audit()
returns trigger as $$
declare
  actor_id uuid;
  actor_role_val user_role;
  actor_email_val text;
  old_data jsonb;
  new_data jsonb;
begin
  -- Extract actor information from JWT claims or current context
  actor_id := nullif(current_setting('app.current_user_id', true), '')::uuid;
  actor_role_val := nullif(current_setting('app.current_user_role', true), '')::user_role;
  actor_email_val := nullif(current_setting('app.current_user_email', true), '');
  
  -- Prepare old and new data
  if TG_OP = 'DELETE' then
    old_data := to_jsonb(OLD);
    new_data := null;
  elsif TG_OP = 'UPDATE' then
    old_data := to_jsonb(OLD);
    new_data := to_jsonb(NEW);
  elsif TG_OP = 'INSERT' then
    old_data := null;
    new_data := to_jsonb(NEW);
  end if;
  
  -- Insert audit log
  insert into enhanced_audit_logs (
    actor_user_id,
    actor_role,
    actor_email,
    action,
    target_type,
    target_id,
    old_values,
    new_values,
    metadata,
    request_id
  ) values (
    actor_id,
    actor_role_val,
    actor_email_val,
    case 
      when TG_OP = 'INSERT' then 'CREATE_' || upper(TG_TABLE_NAME)
      when TG_OP = 'UPDATE' then 'UPDATE_' || upper(TG_TABLE_NAME)
      when TG_OP = 'DELETE' then 'DELETE_' || upper(TG_TABLE_NAME)
    end::audit_action,
    case TG_TABLE_NAME
      when 'users' then 'USER'
      when 'institutes' then 'INSTITUTE'
      when 'students' then 'STUDENT'
      when 'file_metadata' then 'FILE'
      when 'verification_requests' then 'VERIFICATION'
      else 'SYSTEM'
    end::audit_target,
    coalesce(NEW.id, OLD.id),
    old_data,
    new_data,
    jsonb_build_object(
      'table_name', TG_TABLE_NAME,
      'operation', TG_OP,
      'timestamp', now()
    ),
    nullif(current_setting('app.request_id', true), '')
  );
  
  return coalesce(NEW, OLD);
end;
$$ language plpgsql security definer;

-- Apply enhanced audit triggers to key tables
drop trigger if exists users_enhanced_audit on users;
create trigger users_enhanced_audit after insert or update or delete on users 
  for each row execute function log_enhanced_audit();

drop trigger if exists institutes_enhanced_audit on institutes;
create trigger institutes_enhanced_audit after insert or update or delete on institutes 
  for each row execute function log_enhanced_audit();

drop trigger if exists students_enhanced_audit on students;
create trigger students_enhanced_audit after insert or update or delete on students 
  for each row execute function log_enhanced_audit();

drop trigger if exists file_metadata_enhanced_audit on file_metadata;
create trigger file_metadata_enhanced_audit after insert or update or delete on file_metadata 
  for each row execute function log_enhanced_audit();

-- Enable RLS on new tables
alter table file_metadata enable row level security;
alter table enhanced_audit_logs enable row level security;
alter table user_profiles enable row level security;
alter table institute_documents enable row level security;
alter table student_documents enable row level security;
alter table verification_requests enable row level security;
alter table system_config enable row level security;
alter table notification_queue enable row level security;

-- RLS Policies for file_metadata
drop policy if exists file_metadata_select_policy on file_metadata;
create policy file_metadata_select_policy on file_metadata
for select
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or uploaded_by::text = (auth.jwt() ->> 'sub')
  or (
    access_level = 'PUBLIC'
  )
  or (
    (auth.jwt() ->> 'role') = 'INSTITUTE' 
    and related_entity_type = 'institute'
    and exists (
      select 1 from institutes i 
      where i.id::text = related_entity_id::text 
      and i.owner_user_id::text = (auth.jwt() ->> 'sub')
    )
  )
  or (
    (auth.jwt() ->> 'role') = 'STUDENT'
    and related_entity_type = 'student'
    and related_entity_id::text = (auth.jwt() ->> 'student_id')
  )
);

drop policy if exists file_metadata_insert_policy on file_metadata;
create policy file_metadata_insert_policy on file_metadata
for insert
with check (
  (auth.jwt() ->> 'is_service') = 'true'
  or uploaded_by::text = (auth.jwt() ->> 'sub')
);

drop policy if exists file_metadata_update_policy on file_metadata;
create policy file_metadata_update_policy on file_metadata
for update
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or uploaded_by::text = (auth.jwt() ->> 'sub')
)
with check (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or uploaded_by::text = (auth.jwt() ->> 'sub')
);

-- RLS Policies for enhanced_audit_logs (admin read-only)
drop policy if exists enhanced_audit_logs_admin_read on enhanced_audit_logs;
create policy enhanced_audit_logs_admin_read on enhanced_audit_logs 
for select 
using ((auth.jwt() ->> 'role') = 'ADMIN');

drop policy if exists enhanced_audit_logs_insert_server_only on enhanced_audit_logs;
create policy enhanced_audit_logs_insert_server_only on enhanced_audit_logs 
for insert 
with check ((auth.jwt() ->> 'is_service') = 'true');

-- RLS Policies for user_profiles
drop policy if exists user_profiles_select_policy on user_profiles;
create policy user_profiles_select_policy on user_profiles
for select
using (
  (auth.jwt() ->> 'role') = 'ADMIN'
  or user_id::text = (auth.jwt() ->> 'sub')
);

drop policy if exists user_profiles_insert_update_policy on user_profiles;
create policy user_profiles_insert_update_policy on user_profiles
for all
using (
  (auth.jwt() ->> 'is_service') = 'true'
  or user_id::text = (auth.jwt() ->> 'sub')
)
with check (
  (auth.jwt() ->> 'is_service') = 'true'
  or user_id::text = (auth.jwt() ->> 'sub')
);

-- RLS Policies for system_config
drop policy if exists system_config_admin_all on system_config;
create policy system_config_admin_all on system_config
for all
using ((auth.jwt() ->> 'role') = 'ADMIN')
with check ((auth.jwt() ->> 'role') = 'ADMIN');

drop policy if exists system_config_public_read on system_config;
create policy system_config_public_read on system_config
for select
using (is_public = true);

-- RLS Policies for notification_queue (admin and service only)
drop policy if exists notification_queue_admin_read on notification_queue;
create policy notification_queue_admin_read on notification_queue
for select
using ((auth.jwt() ->> 'role') = 'ADMIN');

drop policy if exists notification_queue_service_all on notification_queue;
create policy notification_queue_service_all on notification_queue
for all
using ((auth.jwt() ->> 'is_service') = 'true')
with check ((auth.jwt() ->> 'is_service') = 'true');

-- Insert default system configuration
insert into system_config (config_key, config_value, description, is_public) values
  ('file_upload_max_size', '10485760', 'Maximum file upload size in bytes (10MB)', true),
  ('allowed_file_types', '["image/jpeg", "image/png", "application/pdf", "image/jpg"]', 'Allowed MIME types for file uploads', true),
  ('verification_code_expiry_days', '30', 'Number of days verification codes remain valid', false),
  ('max_login_attempts', '5', 'Maximum failed login attempts before account lockout', false),
  ('lockout_duration_minutes', '30', 'Account lockout duration in minutes', false),
  ('notification_retry_delay_minutes', '15', 'Delay between notification retry attempts', false),
  ('audit_log_retention_days', '365', 'Number of days to retain audit logs', false)
on conflict (config_key) do nothing;


-- ============================================================================
-- 003_storage_setup.sql
-- ============================================================================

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


-- ============================================================================
-- 004_storage_policies.sql
-- ============================================================================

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

