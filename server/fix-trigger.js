import './env.js';
import { supabaseAdmin } from './utils/supabase.js';

async function fixTrigger() {
  const newTriggerFunction = `
create or replace function log_enhanced_audit()
returns trigger as $$
declare
  actor_id uuid;
  actor_role_val user_role;
  actor_email_val text;
  old_data jsonb;
  new_data jsonb;
  audit_action_val audit_action;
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
  
  -- Map operations to existing audit actions
  audit_action_val := case 
    when TG_OP = 'INSERT' and TG_TABLE_NAME = 'users' then 'CREATE_INSTITUTE'::audit_action
    when TG_OP = 'UPDATE' and TG_TABLE_NAME = 'users' then 'UPDATE_ROLE'::audit_action
    when TG_OP = 'DELETE' and TG_TABLE_NAME = 'users' then 'DEACTIVATE_USER'::audit_action
    when TG_OP = 'INSERT' and TG_TABLE_NAME = 'institutes' then 'CREATE_INSTITUTE'::audit_action
    when TG_OP = 'UPDATE' and TG_TABLE_NAME = 'institutes' then 'CREATE_INSTITUTE'::audit_action
    when TG_OP = 'DELETE' and TG_TABLE_NAME = 'institutes' then 'REJECT_INSTITUTE'::audit_action
    when TG_OP = 'INSERT' and TG_TABLE_NAME = 'students' then 'CREATE_STUDENT'::audit_action
    when TG_OP = 'UPDATE' and TG_TABLE_NAME = 'students' then 'CREATE_STUDENT'::audit_action
    when TG_OP = 'DELETE' and TG_TABLE_NAME = 'students' then 'DEACTIVATE_USER'::audit_action
    else 'LOGIN'::audit_action -- fallback
  end;
  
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
    audit_action_val,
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
`;

  try {
    console.log('Updating trigger function to use existing enum values...');
    
    // We'll need to use a different approach since we can't execute DDL directly
    // Let's try using the SQL editor approach
    const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/exec`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY
      },
      body: JSON.stringify({ sql: newTriggerFunction })
    });
    
    if (response.ok) {
      console.log('Trigger function updated successfully');
    } else {
      const errorData = await response.text();
      console.log('Error updating trigger:', errorData);
    }
  } catch (err) {
    console.log('Failed to update trigger:', err.message);
  }
}

fixTrigger();