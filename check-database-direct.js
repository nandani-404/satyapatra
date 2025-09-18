import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Missing Supabase configuration');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function checkDatabase() {
  try {
    console.log('🔍 Checking Supabase database...');
    
    // Check users
    const { data: users, error: usersError, count: userCount } = await supabase
      .from('users')
      .select('id, email, role, status, created_at', { count: 'exact' })
      .limit(10);
    
    if (usersError) {
      console.error('❌ Users query error:', usersError);
    } else {
      console.log(`✅ Total users: ${userCount}`);
      if (users && users.length > 0) {
        console.log('📋 Sample users:');
        users.forEach(user => {
          console.log(`  - ${user.email} (${user.role}) - ${user.status}`);
        });
      }
    }
    
    // Check institute users specifically
    const { data: instituteUsers, error: instUsersError, count: instUserCount } = await supabase
      .from('users')
      .select('id, email, role, status, created_at', { count: 'exact' })
      .eq('role', 'INSTITUTE');
    
    if (instUsersError) {
      console.error('❌ Institute users query error:', instUsersError);
    } else {
      console.log(`\n🏫 Institute users: ${instUserCount}`);
      if (instituteUsers && instituteUsers.length > 0) {
        console.log('📋 Institute users:');
        instituteUsers.forEach(user => {
          console.log(`  - ${user.email} (${user.status})`);
        });
      }
    }
    
    // Check institutions
    const { data: institutions, error: instError, count: instCount } = await supabase
      .from('institutes')
      .select('id, name, code, contact_email, owner_user_id, approved_by_admin', { count: 'exact' })
      .limit(10);
    
    if (instError) {
      console.error('❌ Institutions query error:', instError);
    } else {
      console.log(`\n🏛️ Total institutions: ${instCount}`);
      if (institutions && institutions.length > 0) {
        console.log('📋 Sample institutions:');
        institutions.forEach(inst => {
          console.log(`  - ${inst.name} (${inst.code}) - ${inst.approved_by_admin ? 'Approved' : 'Pending'}`);
        });
      }
    }
    
    // Calculate missing institutions
    const missingInstitutions = (instUserCount || 0) - (instCount || 0);
    console.log(`\n📊 Analysis:`);
    console.log(`  - Institute users: ${instUserCount || 0}`);
    console.log(`  - Existing institutions: ${instCount || 0}`);
    console.log(`  - Missing institutions: ${missingInstitutions}`);
    
    if (missingInstitutions > 0) {
      console.log(`\n💡 Recommendation: Run simple sync to create ${missingInstitutions} missing institutions`);
    }
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
  }
}

checkDatabase();