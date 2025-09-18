import './env.js';
import { supabaseAdmin } from './utils/supabase.js';
import { enhancedInstituteRegistrationSchema } from './utils/validation.js';
import bcrypt from 'bcryptjs';

async function testRegistration() {
  const testData = {
    instituteName: "Test Institute",
    code: "TEST123",
    contactEmail: "test@institute.edu",
    contactPhone: "1234567890",
    ownerEmail: "owner@test.com",
    ownerPassword: "TestPass123"
  };

  console.log('Testing registration with data:', testData);

  try {
    // Test validation
    console.log('\n1. Testing validation...');
    const parsed = enhancedInstituteRegistrationSchema.safeParse(testData);
    if (!parsed.success) {
      console.log('Validation failed:', parsed.error.errors);
      return;
    }
    console.log('Validation passed');

    // Test existing institute check
    console.log('\n2. Checking for existing institute...');
    const { data: existingInstitute } = await supabaseAdmin
      .from('institutes')
      .select('id, code, contact_email')
      .or(`code.eq.${testData.code},contact_email.eq.${testData.contactEmail}`)
      .single();

    if (existingInstitute) {
      console.log('Institute already exists:', existingInstitute);
      return;
    }
    console.log('No existing institute found');

    // Test existing user check
    console.log('\n3. Checking for existing user...');
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .eq('email', testData.ownerEmail)
      .single();

    if (existingUser) {
      console.log('User already exists:', existingUser);
      return;
    }
    console.log('No existing user found');

    // Test password hashing
    console.log('\n4. Testing password hashing...');
    const passwordHash = await bcrypt.hash(testData.ownerPassword, 12);
    console.log('Password hashed successfully');

    // Test user creation
    console.log('\n5. Testing user creation...');
    const { data: userRecord, error: userErr } = await supabaseAdmin
      .from('users')
      .insert({ 
        email: testData.ownerEmail, 
        password_hash: passwordHash, 
        role: 'INSTITUTE', 
        status: 'PENDING_APPROVAL' 
      })
      .select('*')
      .single();

    if (userErr) {
      console.log('User creation failed:', userErr);
      return;
    }
    console.log('User created successfully:', userRecord.id);

    // Test institute creation
    console.log('\n6. Testing institute creation...');
    const instituteData = {
      owner_user_id: userRecord.id,
      name: testData.instituteName,
      code: testData.code.toUpperCase(),
      contact_email: testData.contactEmail,
      contact_phone: testData.contactPhone || null,
      approved_by_admin: false
    };

    const { data: instituteRecord, error: instErr } = await supabaseAdmin
      .from('institutes')
      .insert(instituteData)
      .select('*')
      .single();

    if (instErr) {
      console.log('Institute creation failed:', instErr);
      // Cleanup user
      await supabaseAdmin.from('users').delete().eq('id', userRecord.id);
      return;
    }

    console.log('Institute created successfully:', instituteRecord.id);
    console.log('\nRegistration test completed successfully!');

    // Cleanup
    console.log('\n7. Cleaning up test data...');
    await supabaseAdmin.from('institutes').delete().eq('id', instituteRecord.id);
    await supabaseAdmin.from('users').delete().eq('id', userRecord.id);
    console.log('Cleanup completed');

  } catch (error) {
    console.error('Test failed with error:', error);
  }
}

testRegistration();