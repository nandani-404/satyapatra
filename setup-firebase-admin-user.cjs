const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

console.log('🚀 Starting Firebase admin creation script...');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('Environment check:');
console.log('- SUPABASE_URL:', SUPABASE_URL ? 'Set' : 'Missing');
console.log('- SUPABASE_SERVICE_ROLE_KEY:', SUPABASE_SERVICE_ROLE_KEY ? 'Set' : 'Missing');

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

async function createFirebaseAdmin() {
  console.log('🔧 Creating Firebase admin user in Supabase...');
  
  try {
    // Check if the Firebase admin already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .eq('email', 'admin@satyapatra.edu')
      .single();

    if (existingUser) {
      console.log('✅ Firebase admin user already exists:', existingUser.email);
      return existingUser;
    }

    // Create the Firebase admin user
    const { data: newUser, error: createError } = await supabase
      .from('users')
      .insert([
        {
          email: 'admin@satyapatra.edu',
          role: 'ADMIN',
          status: 'ACTIVE',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (createError) {
      console.error('❌ Error creating Firebase admin:', createError);
      return null;
    }

    console.log('✅ Successfully created Firebase admin user:');
    console.log('  - Email:', newUser.email);
    console.log('  - Role:', newUser.role);
    console.log('  - Status:', newUser.status);
    console.log('  - ID:', newUser.id);

    return newUser;

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    return null;
  }
}

async function verifyBothAdmins() {
  console.log('\n🔍 Verifying both admin users...');
  
  const { data: admins, error } = await supabase
    .from('users')
    .select('*')
    .eq('role', 'ADMIN')
    .order('created_at');

  if (error) {
    console.error('❌ Error fetching admins:', error);
    return;
  }

  console.log(`✅ Found ${admins.length} admin users:`);
  admins.forEach((admin, index) => {
    console.log(`  ${index + 1}. ${admin.email} (${admin.status}) - Created: ${new Date(admin.created_at).toLocaleDateString()}`);
  });
}

async function main() {
  console.log('🚀 Setting up Firebase admin user for sync...\n');
  
  const admin = await createFirebaseAdmin();
  if (admin) {
    await verifyBothAdmins();
    console.log('\n✅ Firebase admin setup complete!');
    console.log('🔄 You can now test the Firebase-Supabase sync.');
  } else {
    console.log('\n❌ Failed to create Firebase admin user.');
  }
}

main().catch(console.error);