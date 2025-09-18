// Credential Generator for all user types
import { authService } from '../services/authService';

// Test credentials for different user types
export const testCredentials = {
  admin: {
    email: 'admin@satyapatra.edu',
    password: 'Admin@2024',
    userData: {
      displayName: 'System Administrator',
      userType: 'admin',
      phone: '+91-9876543210'
    }
  },
  institutions: [
    {
      email: 'admin@mit.edu',
      password: 'MIT@2024',
      userData: {
        displayName: 'MIT Administrator',
        userType: 'institute',
        instituteData: {
          instituteName: 'Massachusetts Institute of Technology',
          instituteCode: 'MIT',
          instituteType: 'university',
          establishedYear: 1861,
          address: '77 Massachusetts Avenue',
          city: 'Cambridge',
          state: 'Massachusetts',
          pincode: '02139',
          website: 'https://web.mit.edu',
          affiliatedUniversity: 'Independent',
          accreditation: 'NEASC'
        }
      }
    },
    {
      email: 'admin@stanford.edu',
      password: 'Stanford@2024',
      userData: {
        displayName: 'Stanford Administrator',
        userType: 'institute',
        instituteData: {
          instituteName: 'Stanford University',
          instituteCode: 'STANFORD',
          instituteType: 'university',
          establishedYear: 1885,
          address: '450 Serra Mall',
          city: 'Stanford',
          state: 'California',
          pincode: '94305',
          website: 'https://www.stanford.edu',
          affiliatedUniversity: 'Independent',
          accreditation: 'WSCUC'
        }
      }
    },
    {
      email: 'admin@iitd.ac.in',
      password: 'IITD@2024',
      userData: {
        displayName: 'IIT Delhi Administrator',
        userType: 'institute',
        instituteData: {
          instituteName: 'Indian Institute of Technology Delhi',
          instituteCode: 'IITD',
          instituteType: 'university',
          establishedYear: 1961,
          address: 'Hauz Khas',
          city: 'New Delhi',
          state: 'Delhi',
          pincode: '110016',
          website: 'https://home.iitd.ac.in',
          affiliatedUniversity: 'Independent',
          accreditation: 'NAAC A++'
        }
      }
    }
  ],
  students: [
    // MIT Students
    {
      email: 'cs2024001@mit.edu',
      password: 'cs2024001@2024',
      userData: {
        displayName: 'John Smith',
        userType: 'student',
        studentData: {
          rollNumber: 'CS2024001',
          course: 'Computer Science',
          semester: 6,
          enrollmentYear: 2024,
          institutionCode: 'MIT'
        }
      }
    },
    {
      email: 'ee2024002@mit.edu',
      password: 'ee2024002@2024',
      userData: {
        displayName: 'Emily Johnson',
        userType: 'student',
        studentData: {
          rollNumber: 'EE2024002',
          course: 'Electrical Engineering',
          semester: 4,
          enrollmentYear: 2024,
          institutionCode: 'MIT'
        }
      }
    },
    // Stanford Students
    {
      email: 'cs2024001@stanford.edu',
      password: 'cs2024001@2024',
      userData: {
        displayName: 'Michael Brown',
        userType: 'student',
        studentData: {
          rollNumber: 'CS2024001',
          course: 'Computer Science',
          semester: 8,
          enrollmentYear: 2024,
          institutionCode: 'STANFORD'
        }
      }
    },
    {
      email: 'me2024003@stanford.edu',
      password: 'me2024003@2024',
      userData: {
        displayName: 'Sarah Davis',
        userType: 'student',
        studentData: {
          rollNumber: 'ME2024003',
          course: 'Mechanical Engineering',
          semester: 6,
          enrollmentYear: 2024,
          institutionCode: 'STANFORD'
        }
      }
    },
    // IIT Delhi Students
    {
      email: 'cs2024001@iitd.ac.in',
      password: 'cs2024001@2024',
      userData: {
        displayName: 'Rahul Sharma',
        userType: 'student',
        studentData: {
          rollNumber: 'CS2024001',
          course: 'Computer Science & Engineering',
          semester: 7,
          enrollmentYear: 2024,
          institutionCode: 'IITD'
        }
      }
    },
    {
      email: 'ee2024005@iitd.ac.in',
      password: 'ee2024005@2024',
      userData: {
        displayName: 'Priya Patel',
        userType: 'student',
        studentData: {
          rollNumber: 'EE2024005',
          course: 'Electrical Engineering',
          semester: 5,
          enrollmentYear: 2024,
          institutionCode: 'IITD'
        }
      }
    }
  ]
};

// Generate all test credentials
export const generateAllCredentials = async () => {
  const results = {
    admin: null,
    institutions: [],
    students: [],
    errors: []
  };

  console.log('🚀 Starting credential generation for all user types...\n');

  try {
    // Generate Admin
    console.log('👑 Creating Admin Account...');
    try {
      const adminResult = await authService.signUp(
        testCredentials.admin.email,
        testCredentials.admin.password,
        testCredentials.admin.userData
      );
      results.admin = {
        email: testCredentials.admin.email,
        password: testCredentials.admin.password,
        uid: adminResult.user.uid,
        status: 'success'
      };
      console.log('✅ Admin created successfully');
    } catch (error) {
      results.errors.push({ type: 'admin', error: error.message });
      console.log('❌ Admin creation failed:', error.message);
    }

    // Generate Institutions
    console.log('\n🏫 Creating Institution Accounts...');
    for (const institution of testCredentials.institutions) {
      try {
        const institutionResult = await authService.signUp(
          institution.email,
          institution.password,
          institution.userData
        );
        results.institutions.push({
          email: institution.email,
          password: institution.password,
          name: institution.userData.instituteData.instituteName,
          code: institution.userData.instituteData.instituteCode,
          uid: institutionResult.user.uid,
          status: 'success'
        });
        console.log(`✅ ${institution.userData.instituteData.instituteName} created`);
        
        // Wait between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        results.errors.push({ 
          type: 'institution', 
          name: institution.userData.instituteData.instituteName,
          error: error.message 
        });
        console.log(`❌ ${institution.userData.instituteData.instituteName} failed:`, error.message);
      }
    }

    // Generate Students
    console.log('\n🎓 Creating Student Accounts...');
    for (const student of testCredentials.students) {
      try {
        const studentResult = await authService.signUp(
          student.email,
          student.password,
          student.userData
        );
        results.students.push({
          email: student.email,
          password: student.password,
          name: student.userData.displayName,
          rollNumber: student.userData.studentData.rollNumber,
          institution: student.userData.studentData.institutionCode,
          uid: studentResult.user.uid,
          status: 'success'
        });
        console.log(`✅ ${student.userData.displayName} (${student.userData.studentData.rollNumber}) created`);
        
        // Wait between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        results.errors.push({ 
          type: 'student', 
          name: student.userData.displayName,
          error: error.message 
        });
        console.log(`❌ ${student.userData.displayName} failed:`, error.message);
      }
    }

    return results;
  } catch (error) {
    console.error('💥 Fatal error during credential generation:', error);
    throw error;
  }
};

// Test login for all generated credentials
export const testAllLogins = async () => {
  console.log('🔐 Testing login for all generated credentials...\n');
  
  const loginResults = {
    successful: [],
    failed: [],
    total: 0
  };

  // Test admin login
  console.log('👑 Testing Admin Login...');
  try {
    const result = await authService.signIn(
      testCredentials.admin.email,
      testCredentials.admin.password
    );
    loginResults.successful.push({
      type: 'admin',
      email: testCredentials.admin.email,
      name: 'System Administrator'
    });
    console.log('✅ Admin login successful');
    await authService.signOut();
  } catch (error) {
    loginResults.failed.push({
      type: 'admin',
      email: testCredentials.admin.email,
      error: error.message
    });
    console.log('❌ Admin login failed:', error.message);
  }
  loginResults.total++;

  // Test institution logins
  console.log('\n🏫 Testing Institution Logins...');
  for (const institution of testCredentials.institutions) {
    try {
      const result = await authService.signIn(
        institution.email,
        institution.password
      );
      loginResults.successful.push({
        type: 'institution',
        email: institution.email,
        name: institution.userData.instituteData.instituteName
      });
      console.log(`✅ ${institution.userData.instituteData.instituteName} login successful`);
      await authService.signOut();
    } catch (error) {
      loginResults.failed.push({
        type: 'institution',
        email: institution.email,
        name: institution.userData.instituteData.instituteName,
        error: error.message
      });
      console.log(`❌ ${institution.userData.instituteData.instituteName} login failed:`, error.message);
    }
    loginResults.total++;
    
    // Wait between requests
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  // Test student logins
  console.log('\n🎓 Testing Student Logins...');
  for (const student of testCredentials.students) {
    try {
      const result = await authService.signIn(
        student.email,
        student.password
      );
      loginResults.successful.push({
        type: 'student',
        email: student.email,
        name: student.userData.displayName,
        rollNumber: student.userData.studentData.rollNumber
      });
      console.log(`✅ ${student.userData.displayName} (${student.userData.studentData.rollNumber}) login successful`);
      await authService.signOut();
    } catch (error) {
      loginResults.failed.push({
        type: 'student',
        email: student.email,
        name: student.userData.displayName,
        error: error.message
      });
      console.log(`❌ ${student.userData.displayName} login failed:`, error.message);
    }
    loginResults.total++;
    
    // Wait between requests
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  return loginResults;
};

// Generate credentials summary
export const generateCredentialsSummary = (results) => {
  const summary = {
    total: 0,
    successful: 0,
    failed: 0,
    admin: results.admin ? 1 : 0,
    institutions: results.institutions.length,
    students: results.students.length,
    errors: results.errors.length
  };

  summary.total = summary.admin + summary.institutions + summary.students;
  summary.successful = summary.total - summary.errors;
  summary.failed = summary.errors;

  return summary;
};

// Export all credentials for easy access
export const getAllCredentials = () => {
  const allCredentials = [];

  // Add admin
  allCredentials.push({
    type: 'admin',
    email: testCredentials.admin.email,
    password: testCredentials.admin.password,
    name: testCredentials.admin.userData.displayName
  });

  // Add institutions
  testCredentials.institutions.forEach(institution => {
    allCredentials.push({
      type: 'institution',
      email: institution.email,
      password: institution.password,
      name: institution.userData.instituteData.instituteName,
      code: institution.userData.instituteData.instituteCode
    });
  });

  // Add students
  testCredentials.students.forEach(student => {
    allCredentials.push({
      type: 'student',
      email: student.email,
      password: student.password,
      name: student.userData.displayName,
      rollNumber: student.userData.studentData.rollNumber,
      institution: student.userData.studentData.institutionCode
    });
  });

  return allCredentials;
};