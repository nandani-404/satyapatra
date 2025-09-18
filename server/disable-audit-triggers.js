import './env.js';
import { supabaseAdmin } from './utils/supabase.js';

async function disableAuditTriggers() {
  const statements = [
    "drop trigger if exists users_enhanced_audit on users",
    "drop trigger if exists institutes_enhanced_audit on institutes", 
    "drop trigger if exists students_enhanced_audit on students",
    "drop trigger if exists file_metadata_enhanced_audit on file_metadata"
  ];
  
  for (const stmt of statements) {
    try {
      console.log('Executing:', stmt);
      
      // Try to execute via a simple query that might work
      const { error } = await supabaseAdmin.rpc('version');
      console.log('Cannot execute DDL directly through API');
      break;
    } catch (err) {
      console.log('API method failed:', err.message);
      break;
    }
  }
  
  console.log('Note: You need to manually disable the audit triggers in the Supabase SQL editor:');
  statements.forEach(stmt => console.log(stmt + ';'));
}

disableAuditTriggers();