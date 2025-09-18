// Complete Authentication System Test
import { 
  generateAllCredentials, 
  testAllLogins, 
  generateCredentialsSummary,
  getAllCredentials,
  testCredentials 
} from './utils/credentialGenerator.js';
import { authService } from './services/authService.js';

// Main test function
export const runCompleteAuthTest = async () => {
  console.log('🧪 COMPLETE AUTHENTICATION SYSTEM TEST');
  console.log('=====================================\n');

  try {
    // Step 1: Generate all credentials
    console.log('📝 STEP 1: Generating All User Credentials');
    console.log('------------------------------------------');
    const generationResults = await generateAllCredentials();
    
    // Display generation summary
    const summary = generateCredentialsSummary(generationResults);
    console.log('\n📊 GENERATION SUMMARY:');
    console.log(`Total Accounts: ${summary.total}`);
    console.log(`✅ Successful: ${summary.successful}`);
    console.log(`❌ Failed: ${summary.failed}`);
    console.log(`👑 Admin: ${summary.admin}`);
    console.log(`🏫 Institutions: ${summary.institutions}`);
    console.log(`🎓 Students: ${summary.students}`);

    if (generationResults.errors.length > 0) {
      console.log('\n⚠️ GENERATION ERRORS:');
      generationResults.errors.forEach(error => {
        console.log(`- ${error.type}: ${error.name || 'N/A'} - ${error.error}`);
      });
    }

    // Step 2: Test all logins
    console.log('\n\n🔐 STEP 2: Testing All Login Credentials');
    console.log('----------------------------------------');
    const loginResults = await testAllLogins();
    
    console.log('\n📊 LOGIN TEST SUMMARY:');
    console.log(`Total Tests: ${loginResults.total}`);
    console.log(`✅ Successful: ${loginResults.successful.length}`);
    console.log(`❌ Failed: ${loginResults.failed.length}`);
    console.log(`Success Rate: ${((loginResults.successful.length / loginResults.total) * 100).toFixed(1)}%`);

    if (loginResults.failed.length > 0) {
      console.log('\n⚠️ LOGIN FAILURES:');
      loginResults.failed.forEach(failure => {
        console.log(`- ${failure.type}: ${failure.email} - ${failure.error}`);
      });
    }

    // Step 3: Display all credentials
    console.log('\n\n📋 STEP 3: All Generated Credentials');
    console.log('-----------------------------------');
    displayAllCredentials();

    // Step 4: Test role-based routing
    console.log('\n\n🛣️ STEP 4: Testing Role-Based Routing');
    console.log('------------------------------------');
    await testRoleBasedRouting();

    console.log('\n\n🎉 COMPLETE AUTHENTICATION SYSTEM TEST FINISHED!');
    console.log('================================================');

    return {
      generation: generationResults,
      login: loginResults,
      summary: summary
    };

  } catch (error) {
    console.error('💥 FATAL ERROR:', error);
    throw error;
  }
};

// Display all credentials in a formatted table
const displayAllCredentials = () => {
  const credentials = getAllCredentials();
  
  console.log('\n👑 ADMIN CREDENTIALS:');
  console.log('Email: admin@satyapatra.edu');
  console.log('Password: Admin@2024');
  console.log('Login URL: /admin-login');

  console.log('\n🏫 INSTITUTION CREDENTIALS:');
  testCredentials.institutions.forEach(institution => {
    console.log(`\n${institution.userData.instituteData.instituteName}:`);
    console.log(`Email: ${institution.email}`);
    console.log(`Password: ${institution.password}`);
    console.log(`Code: ${institution.userData.instituteData.instituteCode}`);
    console.log('Login URL: /institution-login');
  });

  console.log('\n🎓 STUDENT CREDENTIALS:');
  testCredentials.students.forEach(student => {
    console.log(`\n${student.userData.displayName} (${student.userData.studentData.institutionCode}):`);
    console.log(`Email: ${student.email}`);
    console.log(`Password: ${student.password}`);
    console.log(`Roll Number: ${student.userData.studentData.rollNumber}`);
    console.log(`Course: ${student.userData.studentData.course}`);
    console.log('Login URL: /login');
  });
};

// Test role-based routing
const testRoleBasedRouting = async () => {
  const routingTests = [
    {
      type: 'admin',
      email: testCredentials.admin.email,
      password: testCredentials.admin.password,
      expectedRoute: '/admin'
    },
    {
      type: 'institution',
      email: testCredentials.institutions[0].email,
      password: testCredentials.institutions[0].password,
      expectedRoute: '/institution'
    },
    {
      type: 'student',
      email: testCredentials.students[0].email,
      password: testCredentials.students[0].password,
      expectedRoute: '/student-portal'
    }
  ];

  for (const test of routingTests) {
    try {
      console.log(`Testing ${test.type} routing...`);
      const result = await authService.signIn(test.email, test.password);
      
      if (result.userData?.userType === test.type) {
        console.log(`✅ ${test.type} role verified - should redirect to ${test.expectedRoute}`);
      } else {
        console.log(`❌ ${test.type} role mismatch - got ${result.userData?.userType}`);
      }
      
      await authService.signOut();
    } catch (error) {
      console.log(`❌ ${test.type} routing test failed:`, error.message);
    }
  }
};

// Quick login test for specific user type
export const quickLoginTest = async (userType) => {
  console.log(`🔐 Quick login test for ${userType}...`);
  
  let testUser;
  switch (userType) {
    case 'admin':
      testUser = testCredentials.admin;
      break;
    case 'institution':
      testUser = testCredentials.institutions[0];
      break;
    case 'student':
      testUser = testCredentials.students[0];
      break;
    default:
      console.log('❌ Invalid user type');
      return;
  }

  try {
    const result = await authService.signIn(testUser.email, testUser.password);
    console.log(`✅ ${userType} login successful:`, result.user.email);
    console.log(`Role: ${result.userData?.userType}`);
    await authService.signOut();
    return result;
  } catch (error) {
    console.log(`❌ ${userType} login failed:`, error.message);
    throw error;
  }
};

// Export credentials for manual testing
export const exportCredentialsForTesting = () => {
  const credentials = {
    admin: {
      loginUrl: '/admin-login',
      email: testCredentials.admin.email,
      password: testCredentials.admin.password
    },
    institutions: testCredentials.institutions.map(inst => ({
      loginUrl: '/institution-login',
      name: inst.userData.instituteData.instituteName,
      email: inst.email,
      password: inst.password,
      code: inst.userData.instituteData.instituteCode
    })),
    students: testCredentials.students.map(student => ({
      loginUrl: '/login',
      name: student.userData.displayName,
      email: student.email,
      password: student.password,
      rollNumber: student.userData.studentData.rollNumber,
      institution: student.userData.studentData.institutionCode
    }))
  };

  console.log('📋 CREDENTIALS FOR MANUAL TESTING:');
  console.log(JSON.stringify(credentials, null, 2));
  
  return credentials;
};

// Make functions available globally for browser console testing
if (typeof window !== 'undefined') {
  window.authTest = {
    runComplete: runCompleteAuthTest,
    quickLogin: quickLoginTest,
    exportCredentials: exportCredentialsForTesting,
    generateAll: generateAllCredentials,
    testLogins: testAllLogins
  };
  
  console.log('🔧 Authentication test functions available:');
  console.log('- window.authTest.runComplete() - Run complete test suite');
  console.log('- window.authTest.quickLogin("admin|institution|student") - Quick login test');
  console.log('- window.authTest.exportCredentials() - Export all credentials');
  console.log('- window.authTest.generateAll() - Generate all credentials');
  console.log('- window.authTest.testLogins() - Test all logins');
}