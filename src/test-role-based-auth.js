// Test role-based authentication system
import { authService } from './services/authService';

// Test data for different user types
const testUsers = {
  student: {
    email: 'student@test.com',
    password: 'password123',
    userData: {
      displayName: 'Test Student',
      userType: 'student',
      phone: '9876543210',
      studentData: {
        studentId: 'STU001',
        course: 'B.Tech Computer Science',
        semester: '6',
        enrollmentYear: '2022'
      }
    }
  },
  institute: {
    email: 'institute@test.com',
    password: 'password123',
    userData: {
      displayName: 'Test Institute of Technology',
      userType: 'institute',
      instituteData: {
        instituteName: 'Test Institute of Technology',
        instituteCode: 'TIT001',
        instituteType: 'college',
        establishedYear: '1995',
        address: '123 Education Street',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
        website: 'https://testinstitute.edu',
        affiliatedUniversity: 'Test University',
        accreditation: 'NAAC A+'
      }
    }
  },
  admin: {
    email: 'admin@test.com',
    password: 'password123',
    userData: {
      displayName: 'System Admin',
      userType: 'admin',
      phone: '9876543213'
    }
  }
};

// Test user registration for different roles
export async function testUserRegistration(userType = 'student') {
  try {
    console.log(`🔐 Testing ${userType} registration...`);
    
    const testUser = testUsers[userType];
    if (!testUser) {
      throw new Error(`Invalid user type: ${userType}`);
    }

    const result = await authService.signUp(
      testUser.email,
      testUser.password,
      testUser.userData
    );

    console.log(`✅ ${userType} registration successful:`, result.user.email);
    console.log('📋 User data stored:', result.userData);
    return result;
  } catch (error) {
    console.error(`❌ ${userType} registration failed:`, error.message);
    
    // If user already exists, try to sign in instead
    if (error.message.includes('already exists')) {
      console.log(`ℹ️ User exists, testing login instead...`);
      return await testUserLogin(userType);
    }
    
    throw error;
  }
}

// Test user login for different roles
export async function testUserLogin(userType = 'student') {
  try {
    console.log(`🔑 Testing ${userType} login...`);
    
    const testUser = testUsers[userType];
    if (!testUser) {
      throw new Error(`Invalid user type: ${userType}`);
    }

    const result = await authService.signIn(testUser.email, testUser.password);
    
    console.log(`✅ ${userType} login successful:`, result.user.email);
    console.log('👤 User role:', result.userData?.userType);
    console.log('📋 User data:', result.userData);
    
    return result;
  } catch (error) {
    console.error(`❌ ${userType} login failed:`, error.message);
    throw error;
  }
}

// Test role-based data retrieval
export async function testRoleBasedData() {
  try {
    console.log('📊 Testing role-based data retrieval...');
    
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('No user logged in');
    }

    const userData = await authService.getUserData(currentUser.uid);
    
    console.log('✅ User data retrieved:', userData);
    console.log('🎭 User role:', userData?.userType);
    
    // Test role-specific data
    if (userData?.userType === 'institute' && userData?.instituteData) {
      console.log('🏫 Institute data:', userData.instituteData);
    } else if (userData?.userType === 'student' && userData?.studentData) {
      console.log('🎓 Student data:', userData.studentData);
    } else if (userData?.userType === 'admin') {
      console.log('👑 Admin user confirmed');
    }
    
    return userData;
  } catch (error) {
    console.error('❌ Role-based data test failed:', error.message);
    throw error;
  }
}

// Test complete authentication flow for all roles
export async function testCompleteAuthFlow() {
  console.log('🧪 Starting complete authentication flow test...\n');
  
  const roles = ['student', 'institute', 'admin'];
  
  for (const role of roles) {
    try {
      console.log(`\n=== Testing ${role.toUpperCase()} Flow ===`);
      
      // Test registration
      await testUserRegistration(role);
      
      // Test logout
      await authService.signOut();
      console.log('🚪 Logged out successfully');
      
      // Test login
      await testUserLogin(role);
      
      // Test data retrieval
      await testRoleBasedData();
      
      // Test logout again
      await authService.signOut();
      console.log('🚪 Final logout successful');
      
      console.log(`✅ ${role.toUpperCase()} flow completed successfully`);
      
    } catch (error) {
      console.error(`💥 ${role.toUpperCase()} flow failed:`, error.message);
    }
    
    // Wait between tests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n🎉 Complete authentication flow test finished!');
}

// Test password reset
export async function testPasswordReset(email = 'student@test.com') {
  try {
    console.log('📧 Testing password reset...');
    const result = await authService.resetPassword(email);
    console.log('✅ Password reset email sent:', result.message);
    return result;
  } catch (error) {
    console.error('❌ Password reset failed:', error.message);
    throw error;
  }
}

// Test user data update
export async function testUserDataUpdate() {
  try {
    console.log('📝 Testing user data update...');
    
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('No user logged in');
    }

    const updates = {
      phone: '9999999999',
      updatedAt: new Date().toISOString()
    };

    await authService.updateUserData(currentUser.uid, updates);
    console.log('✅ User data updated successfully');
    
    // Verify update
    const userData = await authService.getUserData(currentUser.uid);
    console.log('📋 Updated user data:', userData);
    
    return userData;
  } catch (error) {
    console.error('❌ User data update failed:', error.message);
    throw error;
  }
}

// Make functions available globally for testing
if (typeof window !== 'undefined') {
  window.testRoleAuth = {
    registerStudent: () => testUserRegistration('student'),
    registerInstitute: () => testUserRegistration('institute'),
    registerAdmin: () => testUserRegistration('admin'),
    loginStudent: () => testUserLogin('student'),
    loginInstitute: () => testUserLogin('institute'),
    loginAdmin: () => testUserLogin('admin'),
    testData: testRoleBasedData,
    testComplete: testCompleteAuthFlow,
    testReset: testPasswordReset,
    testUpdate: testUserDataUpdate
  };
  
  console.log('🔧 Role-based auth test functions available:');
  console.log('- window.testRoleAuth.registerStudent()');
  console.log('- window.testRoleAuth.registerInstitute()');
  console.log('- window.testRoleAuth.registerAdmin()');
  console.log('- window.testRoleAuth.loginStudent()');
  console.log('- window.testRoleAuth.loginInstitute()');
  console.log('- window.testRoleAuth.loginAdmin()');
  console.log('- window.testRoleAuth.testData()');
  console.log('- window.testRoleAuth.testComplete()');
  console.log('- window.testRoleAuth.testReset()');
  console.log('- window.testRoleAuth.testUpdate()');
}