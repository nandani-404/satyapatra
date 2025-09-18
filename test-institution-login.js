// Test institution login credentials
import { authService } from './src/services/authService.js';

const testInstitutionLogin = async () => {
  console.log('🧪 Testing Institution Login Credentials');
  console.log('========================================');

  const institutionCredentials = [
    { email: 'admin@mit.edu', password: 'MIT@2024', name: 'MIT' },
    { email: 'admin@stanford.edu', password: 'Stanford@2024', name: 'Stanford' },
    { email: 'admin@iitd.ac.in', password: 'IITD@2024', name: 'IIT Delhi' }
  ];

  for (const cred of institutionCredentials) {
    try {
      console.log(`\n🔐 Testing ${cred.name}:`);
      console.log(`Email: ${cred.email}`);
      console.log(`Password: ${cred.password}`);

      const result = await authService.signIn(cred.email, cred.password);
      
      if (result.data) {
        console.log('✅ Login successful!');
        console.log('User data:', result.data.userData);
        console.log('User type:', result.data.userData?.userType);
        
        // Sign out after test
        await authService.signOut();
      } else {
        console.log('❌ Login failed:', result.error);
      }
    } catch (error) {
      console.log('❌ Login error:', error.message);
    }
  }
};

// Run test when script is loaded
if (typeof window !== 'undefined') {
  window.testInstitutionLogin = testInstitutionLogin;
  console.log('Institution login test loaded. Run: window.testInstitutionLogin()');
}

export { testInstitutionLogin };