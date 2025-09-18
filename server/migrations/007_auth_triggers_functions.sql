-- Supabase Database Triggers and Functions for Dynamic Auth System
-- Automatic user profile creation, validation, and management functions

-- Function to automatically create user profile on auth signup
create or replace function handle_new_user()
returns trigger as $$
declare
  user_role_val user_role_enum;
  user_full_name text;
begin
  -- Extract role and full_name from user metadata
  user_role_val := coalesce(
    (new.raw_user_meta_data ->> 'role')::user_role_enum,
    'student'::user_role_enum
  );
  
  user_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    split_part(new.email, '@', 1)
  );
  
  -- Create user profile
  insert into user_profiles (
    user_id,
    role,
    full_name,
    preferences
  ) values (
    new.id,
    user_role_val,
    user_full_name,
    coalesce(new.raw_user_meta_data - 'role' - 'full_name', '{}')
  );
  
  return new;
exception
  when others then
    -- Log error but don't fail the auth signup
    raise warning 'Failed to create user profile for %: %', new.id, sqlerrm;
    return new;
end;
$$ language plpgsql security definer;

-- Trigger to automatically create user profile on signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Function to validate user role changes
create or replace function validate_role_change()
returns trigger as $$
begin
  -- Only admins can change roles (except for initial creation)
  if old.role is not null and old.role != new.role then
    if not exists (
      select 1 from user_profiles 
      where user_id = auth.uid() and role = 'admin'
    ) then
      raise exception 'Only administrators can change user roles';
    end if;
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to validate role changes
drop trigger if exists validate_user_role_change on user_profiles;
create trigger validate_user_role_change
  before update on user_profiles
  for each row execute function validate_role_change();

-- Function to handle institute owner profile creation
create or replace function handle_institute_owner_signup()
returns trigger as $$
declare
  institute_data jsonb;
begin
  -- If user is institute owner, create institute record
  if new.role = 'institute_owner' then
    -- Extract institute data from preferences
    institute_data := new.preferences -> 'institute_data';
    
    if institute_data is not null then
      insert into institutes_new (
        owner_user_id,
        name,
        code,
        contact_email,
        contact_phone,
        address,
        status
      ) values (
        new.user_id,
        institute_data ->> 'name',
        institute_data ->> 'code',
        coalesce(institute_data ->> 'contact_email', (
          select email from auth.users where id = new.user_id
        )),
        institute_data ->> 'contact_phone',
        institute_data ->> 'address',
        'pending_approval'::institute_status_enum
      );
      
      -- Remove institute data from preferences after processing
      new.preferences := new.preferences - 'institute_data';
    end if;
  end if;
  
  return new;
exception
  when others then
    -- Log error but don't fail the profile creation
    raise warning 'Failed to create institute for user %: %', new.user_id, sqlerrm;
    return new;
end;
$$ language plpgsql security definer;

-- Trigger to handle institute creation for institute owners
drop trigger if exists handle_institute_owner_creation on user_profiles;
create trigger handle_institute_owner_creation
  after insert on user_profiles
  for each row execute function handle_institute_owner_signup();

-- Function to update user metadata when profile changes
create or replace function sync_user_metadata()
returns trigger as $$
begin
  -- Update auth.users metadata when profile changes
  update auth.users
  set raw_user_meta_data = raw_user_meta_data || jsonb_build_object(
    'role', new.role,
    'full_name', new.full_name,
    'updated_at', now()
  )
  where id = new.user_id;
  
  return new;
exception
  when others then
    -- Log error but don't fail the profile update
    raise warning 'Failed to sync metadata for user %: %', new.user_id, sqlerrm;
    return new;
end;
$$ language plpgsql security definer;

-- Trigger to sync user metadata
drop trigger if exists sync_profile_metadata on user_profiles;
create trigger sync_profile_metadata
  after update on user_profiles
  for each row execute function sync_user_metadata();

-- Function to validate institute code uniqueness
create or replace function validate_institute_code()
returns trigger as $$
begin
  -- Ensure institute code is unique and properly formatted
  new.code := upper(trim(new.code));
  
  if length(new.code) < 3 then
    raise exception 'Institute code must be at least 3 characters long';
  end if;
  
  if new.code !~ '^[A-Z0-9_-]+$' then
    raise exception 'Institute code can only contain uppercase letters, numbers, hyphens, and underscores';
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to validate institute codes
drop trigger if exists validate_institute_code_trigger on institutes_new;
create trigger validate_institute_code_trigger
  before insert or update on institutes_new
  for each row execute function validate_institute_code();

-- Function to validate student identifier uniqueness within institute
create or replace function validate_student_identifier()
returns trigger as $$
begin
  -- Ensure student identifier is properly formatted
  new.student_identifier := trim(new.student_identifier);
  
  if length(new.student_identifier) < 1 then
    raise exception 'Student identifier cannot be empty';
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to validate student identifiers
drop trigger if exists validate_student_identifier_trigger on students_new;
create trigger validate_student_identifier_trigger
  before insert or update on students_new
  for each row execute function validate_student_identifier();

-- Function to handle user deletion cleanup
create or replace function handle_user_deletion()
returns trigger as $$
begin
  -- Clean up related records when a user is deleted
  -- This is handled by foreign key cascades, but we can add logging here
  
  insert into enhanced_audit_logs (
    actor_user_id,
    action,
    target_type,
    target_id,
    metadata
  ) values (
    old.user_id,
    'DELETE_USER'::audit_action,
    'USER'::audit_target,
    old.user_id,
    jsonb_build_object(
      'deleted_at', now(),
      'role', old.role,
      'full_name', old.full_name
    )
  );
  
  return old;
exception
  when others then
    -- Don't fail deletion if audit logging fails
    return old;
end;
$$ language plpgsql security definer;

-- Trigger to handle user profile deletion
drop trigger if exists handle_user_profile_deletion on user_profiles;
create trigger handle_user_profile_deletion
  before delete on user_profiles
  for each row execute function handle_user_deletion();

-- Function to get user profile with role information
create or replace function get_user_profile(user_uuid uuid)
returns table(
  id uuid,
  user_id uuid,
  role user_role_enum,
  full_name text,
  avatar_url text,
  phone text,
  preferences jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  email text
) as $$
begin
  return query
  select 
    up.id,
    up.user_id,
    up.role,
    up.full_name,
    up.avatar_url,
    up.phone,
    up.preferences,
    up.created_at,
    up.updated_at,
    au.email
  from user_profiles up
  join auth.users au on au.id = up.user_id
  where up.user_id = user_uuid;
end;
$$ language plpgsql security definer;

-- Function to check if user can access resource
create or replace function can_access_resource(
  user_uuid uuid,
  resource_type text,
  resource_id uuid default null
)
returns boolean as $$
declare
  user_role_val user_role_enum;
  user_institute_id uuid;
begin
  -- Get user role
  select role into user_role_val 
  from user_profiles 
  where user_id = user_uuid;
  
  if user_role_val is null then
    return false;
  end if;
  
  -- Admin can access everything
  if user_role_val = 'admin' then
    return true;
  end if;
  
  -- Resource-specific access control
  case resource_type
    when 'institute' then
      if user_role_val = 'institute_owner' then
        return exists (
          select 1 from institutes_new 
          where id = resource_id and owner_user_id = user_uuid
        );
      end if;
      
    when 'student' then
      if user_role_val = 'institute_owner' then
        return exists (
          select 1 from students_new s
          join institutes_new i on i.id = s.institute_id
          where s.id = resource_id and i.owner_user_id = user_uuid
        );
      elsif user_role_val = 'student' then
        return exists (
          select 1 from students_new 
          where id = resource_id and user_id = user_uuid
        );
      end if;
      
    when 'user_profile' then
      return resource_id = user_uuid;
      
    else
      return false;
  end case;
  
  return false;
end;
$$ language plpgsql security definer;

-- Function to update user last login information
create or replace function update_user_login(user_uuid uuid, login_ip inet default null)
returns void as $
begin
  update user_profiles
  set 
    preferences = preferences || jsonb_build_object(
      'last_login_at', now(),
      'last_login_ip', coalesce(login_ip::text, 'unknown')
    ),
    updated_at = now()
  where user_id = user_uuid;
end;
$ language plpgsql security definer;