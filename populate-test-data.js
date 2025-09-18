import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

console.log('🚀 Populating Supabase with test data for admin panel...');

// Institution data from Firebase test credentials
const institutions = [
  {
    name: 'Massachusetts Institute of Technology',
    code: 'MIT',
    email: 'admin@mit.edu',
    password: 'MIT@2024',
    type: 'University',
    established: 1861,
    address: 'Cambridge, MA, USA',
    phone: '+1-617-253-1000',
    website: 'https://web.mit.edu'
  },
  {
    name: 'Stanford University',
    code: 'STANFORD',
    email: 'admin@stanford.edu',
    password: 'Stanford@2024',
    type: 'University',
    established: 1885,
    address: 'Stanford, CA, USA',
    phone: '+1-650-723-2300',
    website: 'https://www.stanford.edu'
  },
  {
    name: 'Indian Institute of Technology Delhi',
    code: 'IITD',
    email: 'admin@iitd.ac.in',
    password: 'IITD@2024',
    type: 'University',
    established: 1961,
    address: 'New Delhi, India',
    phone: '+91-11-2659-1000',
    website: 'https://home.iitd.ac.in'
  }
];

// Student data from Firebase test credentials
const students = [
  // MIT Students
  {
    institutionCode: 'MIT',
    fullName: 'John Smith',
    email: 'cs2024001@mit.edu',
    password: 'cs2024001@2024',
    rollNumber: 'CS2024001',
    course: 'Computer Science',
    semester: 6
  },
  {
    institutionCode: 'MIT',
    fullName: 'Emily Johnson',
    email: 'ee2024002@mit.edu',
    password: 'ee2024002@2024',
    rollNumber: 'EE2024002',
    course: 'Electrical Engineering',
    semester: 4
  },
  // Stanford Students
  {
    institutionCode: 'STANFORD',
    fullName: 'Michael Brown',
    email: 'cs2024001@stanford.edu',
    password: 'cs2024001@2024',
    rollNumber: 'CS2024001',
    course: 'Computer Science',
    semester: 8
  },
  {
    institutionCode: 'STANFORD',
    fullName: 'Sarah Davis',
    email: 'me2024003@stanford.edu',
    password: 'me2024003@2024',
    rollNumber: 'ME2024003',
    course: 'Mechanical Engineering',
    semester: 6
  },
  // IIT Delhi Students
  {
    institutionCode: 'IITD',
    fullName: 'Rahul Sharma',
    email: 'cs2024001@iitd.ac.in',
    password: 'cs2024001@2024',
    rollNumber: 'CS2024001',
    course: 'Computer Science & Engineering',
    semester: 7
  },
  {
    institutionCode: 'IITD',
    fullName: 'Priya Patel',
    email: 'ee2024005@iitd.ac.in',
    password: 'ee2024005@2024',
    rollNumber: 'EE2024005',
    course: 'Electrical Engineering',
    semester: 5
  }
];

async function populateTestData() {
  const results = {
    users: { created: 0, errors: [] },
    institutions: { created: 0, errors: [] },
    students: { created: 0, errors: [] }
  };

  try {
    console.log('\n📋 Creating institution users and institutions...');
    
    // Create institution users and institutions
    for (const inst of institutions) {
      try {
        // Check if user already exists
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('email', inst.email)
          .single();

        let userId;
        
        if (existingUser) {
          console.log(`⏭️ User already exists: ${inst.email}`);
          userId = existingUser.id;
        } else {
          // Create institution user
          const { data: newUser, error: userError } = await supabase
            .from('users')
            .insert({
              email: inst.email,
              role: 'INSTITUTE',
              status: 'ACTIVE',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .select()
            .single();

          if (userError) throw userError;
          
          userId = newUser.id;
          results.users.created++;
          console.log(`✅ Created user: ${inst.email}`);
        }

        // Check if institution already exists
        const { data: existingInst } = await supabase
          .from('institutes')
          .select('id')
          .eq('code', inst.code)
          .single();

        if (existingInst) {
          console.log(`⏭️ Institution already exists: ${inst.name}`);
        } else {
          // Create institution
          const { error: instError } = await supabase
            .from('institutes')
            .insert({
              owner_user_id: userId,
              name: inst.name,
              code: inst.code,
              contact_email: inst.email,
              contact_phone: inst.phone,
              address: inst.address,
              approved_by_admin: true, // Pre-approve for testing
              approved_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });

          if (instError) throw instError;
          
          results.institutions.created++;
          console.log(`✅ Created institution: ${inst.name}`);
        }

      } catch (error) {
        results.institutions.errors.push({
          institution: inst.name,
          error: error.message
        });
        console.error(`❌ Failed to create institution ${inst.name}:`, error.message);
      }
    }

    console.log('\n👥 Creating students...');
    
    // Create students
    for (const student of students) {
      try {
        // Get institution ID
        const { data: institution, error: instError } = await supabase
          .from('institutes')
          .select('id')
          .eq('code', student.institutionCode)
          .single();

        if (instError || !institution) {
          throw new Error(`Institution ${student.institutionCode} not found`);
        }

        // Check if student already exists
        const { data: existingStudent } = await supabase
          .from('students')
          .select('id')
          .eq('student_identifier', student.rollNumber)
          .eq('institute_id', institution.id)
          .single();

        if (existingStudent) {
          console.log(`⏭️ Student already exists: ${student.fullName}`);
        } else {
          // Create student
          const { error: studentError } = await supabase
            .from('students')
            .insert({
              institute_id: institution.id,
              student_identifier: student.rollNumber,
              full_name: student.fullName,
              email: student.email,
              password_hash: 'hashed_password_placeholder', // In real app, hash the password
              status: 'ACTIVE',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });

          if (studentError) throw studentError;
          
          results.students.created++;
          console.log(`✅ Created student: ${student.fullName} (${student.rollNumber})`);
        }

      } catch (error) {
        results.students.errors.push({
          student: student.fullName,
          error: error.message
        });
        console.error(`❌ Failed to create student ${student.fullName}:`, error.message);
      }
    }

    // Summary
    console.log('\n📊 Population Summary:');
    console.log(`✅ Users created: ${results.users.created}`);
    console.log(`✅ Institutions created: ${results.institutions.created}`);
    console.log(`✅ Students created: ${results.students.created}`);
    
    if (results.users.errors.length > 0) {
      console.log(`❌ User errors: ${results.users.errors.length}`);
    }
    if (results.institutions.errors.length > 0) {
      console.log(`❌ Institution errors: ${results.institutions.errors.length}`);
    }
    if (results.students.errors.length > 0) {
      console.log(`❌ Student errors: ${results.students.errors.length}`);
    }

    // Verify final state
    console.log('\n🔍 Verifying final database state...');
    
    const { data: allInstitutions, count: instCount } = await supabase
      .from('institutes')
      .select('name, code, approved_by_admin', { count: 'exact' });
    
    const { data: allStudents, count: studentCount } = await supabase
      .from('students')
      .select('full_name, student_identifier', { count: 'exact' });

    console.log(`🏛️ Total institutions in database: ${instCount}`);
    allInstitutions?.forEach(inst => {
      console.log(`  - ${inst.name} (${inst.code}) - ${inst.approved_by_admin ? 'Approved' : 'Pending'}`);
    });

    console.log(`👥 Total students in database: ${studentCount}`);
    allStudents?.slice(0, 10).forEach(student => {
      console.log(`  - ${student.full_name} (${student.student_identifier})`);
    });
    
    if (studentCount > 10) {
      console.log(`  ... and ${studentCount - 10} more students`);
    }

    console.log('\n🎉 Test data population complete!');
    console.log('💡 The admin panel should now show all institutions and students.');

  } catch (error) {
    console.error('❌ Population failed:', error.message);
    throw error;
  }
}

populateTestData()
  .then(() => {
    console.log('\n✅ All done! Check your admin panel now.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Population failed:', error.message);
    process.exit(1);
  });