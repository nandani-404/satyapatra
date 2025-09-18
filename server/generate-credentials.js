import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
dotenv.config();

// Debug environment variables
console.log('Environment check:');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? 'Set' : 'Missing');
console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Set' : 'Missing');

// Create Supabase client directly
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// Generate secure random password
function generateSecurePassword(length = 12) {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

// Generate student ID
function generateStudentId(instituteCode) {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(Math.random() * 9000) + 1000; // 4-digit random number
  return `${instituteCode}${year}${randomNum}`;
}

async function createAdminUser() {
  const adminEmail = 'admin@satyapatra.com';
  const adminPassword = generateSecurePassword(16);
  
  try {
    // Check if admin already exists
    const { data: existingAdmin } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .eq('email', adminEmail)
      .eq('role', 'ADMIN')
      .single();

    if (existingAdmin) {
      console.log('❌ Admin user already exists:', adminEmail);
      return null;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    // Create admin user
    const { data: adminUser, error: adminError } = await supabaseAdmin
      .from('users')
      .insert({
        email: adminEmail,
        password_hash: passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE'
      })
      .select('*')
      .single();

    if (adminError) {
      throw new Error(`Failed to create admin: ${adminError.message}`);
    }

    // Create user profile
    await supabaseAdmin
      .from('user_profiles')
      .insert({
        user_id: adminUser.id,
        full_name: 'System Administrator',
        preferences: {
          notifications: {
            email: true,
            security: true,
            updates: true
          }
        }
      });

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', adminEmail);
    console.log('🔑 Password:', adminPassword);
    console.log('🆔 User ID:', adminUser.id);
    
    return {
      id: adminUser.id,
      email: adminEmail,
      password: adminPassword,
      role: 'ADMIN'
    };

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    return null;
  }
}

async function createTestInstitute() {
  const instituteName = 'Demo Institute of Technology';
  const instituteCode = 'DIT';
  const ownerEmail = 'institute@demo.com';
  const ownerPassword = generateSecurePassword(12);

  try {
    // Check if institute already exists
    const { data: existingInstitute } = await supabaseAdmin
      .from('institutes')
      .select('id, code')
      .eq('code', instituteCode)
      .single();

    if (existingInstitute) {
      console.log('❌ Test institute already exists:', instituteCode);
      return existingInstitute;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(ownerPassword, 12);

    // Create institute owner user
    const { data: ownerUser, error: userError } = await supabaseAdmin
      .from('users')
      .insert({
        email: ownerEmail,
        password_hash: passwordHash,
        role: 'INSTITUTE',
        status: 'ACTIVE'
      })
      .select('*')
      .single();

    if (userError) {
      throw new Error(`Failed to create institute owner: ${userError.message}`);
    }

    // Create user profile
    await supabaseAdmin
      .from('user_profiles')
      .insert({
        user_id: ownerUser.id,
        full_name: 'Institute Administrator',
        preferences: {
          notifications: {
            email: true,
            security: true,
            updates: true
          }
        }
      });

    // Create institute
    const { data: institute, error: instituteError } = await supabaseAdmin
      .from('institutes')
      .insert({
        owner_user_id: ownerUser.id,
        name: instituteName,
        code: instituteCode,
        contact_email: ownerEmail,
        contact_phone: '+1-555-0123',
        approved_by_admin: true, // Pre-approve for testing
        approved_at: new Date().toISOString(),
        address: '123 Education Street, Demo City, Demo State, 12345'
      })
      .select('*')
      .single();

    if (instituteError) {
      // Cleanup user if institute creation fails
      await supabaseAdmin.from('users').delete().eq('id', ownerUser.id);
      throw new Error(`Failed to create institute: ${instituteError.message}`);
    }

    console.log('✅ Test institute created successfully!');
    console.log('🏫 Institute:', instituteName, `(${instituteCode})`);
    console.log('📧 Owner Email:', ownerEmail);
    console.log('🔑 Owner Password:', ownerPassword);
    console.log('🆔 Institute ID:', institute.id);

    return {
      id: institute.id,
      name: instituteName,
      code: instituteCode,
      ownerEmail: ownerEmail,
      ownerPassword: ownerPassword,
      ownerId: ownerUser.id
    };

  } catch (error) {
    console.error('❌ Error creating test institute:', error.message);
    return null;
  }
}

async function createTestStudents(institute, count = 3) {
  if (!institute) {
    console.log('❌ No institute provided for student creation');
    return [];
  }

  const students = [];

  for (let i = 1; i <= count; i++) {
    const studentId = generateStudentId(institute.code);
    const studentPassword = generateSecurePassword(10);
    const studentEmail = `student${i}@${institute.code.toLowerCase()}.edu`;
    const fullName = `Test Student ${i}`;

    try {
      // Check if student already exists
      const { data: existingStudent } = await supabaseAdmin
        .from('students')
        .select('id, student_identifier')
        .eq('institute_id', institute.id)
        .eq('student_identifier', studentId)
        .single();

      if (existingStudent) {
        console.log(`❌ Student ${studentId} already exists`);
        continue;
      }

      // Hash password
      const passwordHash = await bcrypt.hash(studentPassword, 12);

      // Create student
      const { data: student, error: studentError } = await supabaseAdmin
        .from('students')
        .insert({
          institute_id: institute.id,
          student_identifier: studentId,
          full_name: fullName,
          email: studentEmail,
          password_hash: passwordHash,
          status: 'ACTIVE'
        })
        .select('*')
        .single();

      if (studentError) {
        console.error(`❌ Error creating student ${i}:`, studentError.message);
        continue;
      }

      students.push({
        id: student.id,
        studentId: studentId,
        fullName: fullName,
        email: studentEmail,
        password: studentPassword,
        instituteCode: institute.code
      });

      console.log(`✅ Student ${i} created successfully!`);
      console.log(`👤 Name: ${fullName}`);
      console.log(`🆔 Student ID: ${studentId}`);
      console.log(`📧 Email: ${studentEmail}`);
      console.log(`🔑 Password: ${studentPassword}`);
      console.log(`🏫 Institute: ${institute.code}`);
      console.log('---');

    } catch (error) {
      console.error(`❌ Error creating student ${i}:`, error.message);
    }
  }

  return students;
}

async function generateCredentials() {
  console.log('🚀 Starting credential generation...\n');

  // Create admin user
  console.log('👑 Creating admin user...');
  const admin = await createAdminUser();
  console.log('');

  // Create test institute
  console.log('🏫 Creating test institute...');
  const institute = await createTestInstitute();
  console.log('');

  // Create test students
  console.log('👥 Creating test students...');
  const students = await createTestStudents(institute, 3);
  console.log('');

  // Summary
  console.log('📋 CREDENTIAL SUMMARY');
  console.log('='.repeat(50));
  
  if (admin) {
    console.log('👑 ADMIN CREDENTIALS:');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Password: ${admin.password}`);
    console.log('');
  }

  if (institute) {
    console.log('🏫 INSTITUTE CREDENTIALS:');
    console.log(`   Institute: ${institute.name} (${institute.code})`);
    console.log(`   Owner Email: ${institute.ownerEmail}`);
    console.log(`   Owner Password: ${institute.ownerPassword}`);
    console.log('');
  }

  if (students.length > 0) {
    console.log('👥 STUDENT CREDENTIALS:');
    students.forEach((student, index) => {
      console.log(`   Student ${index + 1}:`);
      console.log(`     Name: ${student.fullName}`);
      console.log(`     Student ID: ${student.studentId}`);
      console.log(`     Email: ${student.email}`);
      console.log(`     Password: ${student.password}`);
      console.log(`     Institute Code: ${student.instituteCode}`);
      console.log('');
    });
  }

  console.log('✅ Credential generation completed!');
  console.log('\n💡 You can now use these credentials to test the application.');
  console.log('🔐 Make sure to change these passwords in production!');
}

// Run the script
generateCredentials().catch(console.error);