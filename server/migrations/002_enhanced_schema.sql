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