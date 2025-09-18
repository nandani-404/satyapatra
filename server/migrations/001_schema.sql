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


