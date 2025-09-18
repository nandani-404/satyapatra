-- Dynamic Authentication System Migration
-- Integrates existing schema with Supabase Auth and adds user profile management
-- This migration adapts the current custom auth system to work with Supabase Auth

-- Extend existing enums for the dynamic auth system
-- Add new values to existing user_role enum if they don't exist
do $$ 
begin
  if not exists (select 1 from pg_enum where enumlabel = 'INSTITUTE_OWNER' and enumtypid = 'user_role'::regtype) then
    alter type user_role add value 'INSTITUTE_OWNER';
  end if;
end $$;

-- Create new enums for enhanced status tracking
create type if not exists institute_status_enum as enum ('PENDING_APPROVAL', 'APPROVED', 'SUSPENDED', 'REJECTED');
create type if not exists enhanced_student_status as enum ('ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED');

-- User profiles table for Supabase Auth integration
-- This table links Supabase auth.users to our application-specific user data
create table if not exists user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role user_role not null default 'STUDENT',
  full_name text not null,
  avatar_url text,
  phone text,
  preferences jsonb default '{}',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  
  unique(user_id)
);

-- Enhanced institutes table for institute owner registration
create table if not exists institutes_new (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  code text unique not null,
  contact_email text not null,
  contact_phone text,
  address text,
  status institute_status_enum default 'PENDING_APPROVAL',
  approved_at timestamp with time zone,
  approved_by uuid references auth.users(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Enhanced students table for student account management
create table if not exists students_new (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  institute_id uuid references institutes_new(id) on delete cascade,
  student_identifier text not null,
  status enhanced_student_status default 'ACTIVE',
  enrollment_date date,
  graduation_date date,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  
  unique(institute_id, student_identifier),
  unique(user_id)
);

-- Indexes for performance
create index if not exists idx_user_profiles_user_id on user_profiles(user_id);
create index if not exists idx_user_profiles_role on user_profiles(role);
create index if not exists idx_institutes_new_owner on institutes_new(owner_user_id);
create index if not exists idx_institutes_new_status on institutes_new(status);
create index if not exists idx_students_new_user_id on students_new(user_id);
create index if not exists idx_students_new_institute on students_new(institute_id);
create index if not exists idx_students_new_status on students_new(status);

-- Updated triggers for timestamp management
drop trigger if exists user_profiles_set_updated_at on user_profiles;
create trigger user_profiles_set_updated_at before update on user_profiles 
  for each row execute function set_updated_at();

drop trigger if exists institutes_new_set_updated_at on institutes_new;
create trigger institutes_new_set_updated_at before update on institutes_new 
  for each row execute function set_updated_at();

drop trigger if exists students_new_set_updated_at on students_new;
create trigger students_new_set_updated_at before update on students_new 
  for each row execute function set_updated_at();

-- Enable RLS on new tables
alter table user_profiles enable row level security;
alter table institutes_new enable row level security;
alter table students_new enable row level security;

-- RLS Policies for user_profiles
drop policy if exists user_profiles_select_own on user_profiles;
create policy user_profiles_select_own on user_profiles
  for select using (
    auth.uid() = user_id
    or exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
  );

drop policy if exists user_profiles_update_own on user_profiles;
create policy user_profiles_update_own on user_profiles
  for update using (
    auth.uid() = user_id
    or exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
  );

drop policy if exists user_profiles_insert_own on user_profiles;
create policy user_profiles_insert_own on user_profiles
  for insert with check (
    auth.uid() = user_id
    or exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
  );

-- RLS Policies for institutes_new
drop policy if exists institutes_new_select_policy on institutes_new;
create policy institutes_new_select_policy on institutes_new
  for select using (
    exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
    or auth.uid() = owner_user_id
  );

drop policy if exists institutes_new_insert_policy on institutes_new;
create policy institutes_new_insert_policy on institutes_new
  for insert with check (
    auth.uid() = owner_user_id
    or exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
  );

drop policy if exists institutes_new_update_policy on institutes_new;
create policy institutes_new_update_policy on institutes_new
  for update using (
    exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
    or (auth.uid() = owner_user_id and status = 'PENDING_APPROVAL')
  );

-- RLS Policies for students_new
drop policy if exists students_new_select_policy on students_new;
create policy students_new_select_policy on students_new
  for select using (
    exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
    or auth.uid() = user_id
    or exists (
      select 1 from institutes_new i 
      where i.id = institute_id and i.owner_user_id = auth.uid()
    )
  );

drop policy if exists students_new_insert_policy on students_new;
create policy students_new_insert_policy on students_new
  for insert with check (
    exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
    or exists (
      select 1 from institutes_new i 
      where i.id = institute_id and i.owner_user_id = auth.uid()
    )
  );

drop policy if exists students_new_update_policy on students_new;
create policy students_new_update_policy on students_new
  for update using (
    exists (
      select 1 from user_profiles up 
      where up.user_id = auth.uid() and up.role = 'ADMIN'
    )
    or exists (
      select 1 from institutes_new i 
      where i.id = institute_id and i.owner_user_id = auth.uid()
    )
  );

-- Database functions for role validation and user management
create or replace function get_user_role(user_uuid uuid)
returns user_role_enum as $$
begin
  return (
    select role from user_profiles 
    where user_id = user_uuid
  );
end;
$$ language plpgsql security definer;

create or replace function has_role(user_uuid uuid, required_role user_role_enum)
returns boolean as $$
begin
  return (
    select role = required_role from user_profiles 
    where user_id = user_uuid
  );
end;
$$ language plpgsql security definer;

create or replace function has_permission(user_uuid uuid, permission_name text)
returns boolean as $$
declare
  user_role_val user_role_enum;
begin
  select role into user_role_val from user_profiles where user_id = user_uuid;
  
  -- Admin has all permissions
  if user_role_val = 'admin' then
    return true;
  end if;
  
  -- Institute owner permissions
  if user_role_val = 'institute_owner' then
    return permission_name in ('manage_students', 'view_institute', 'update_institute');
  end if;
  
  -- Student permissions
  if user_role_val = 'student' then
    return permission_name in ('view_profile', 'update_profile', 'view_documents');
  end if;
  
  return false;
end;
$$ language plpgsql security definer;

create or replace function get_redirect_path(user_uuid uuid)
returns text as $$
declare
  user_role_val user_role_enum;
begin
  select role into user_role_val from user_profiles where user_id = user_uuid;
  
  case user_role_val
    when 'admin' then
      return '/admin-dashboard';
    when 'institute_owner' then
      return '/institution-portal';
    when 'student' then
      return '/student-portal';
    else
      return '/';
  end case;
end;
$$ language plpgsql security definer;