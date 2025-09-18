// Quick setup script for test users
import { runCompleteAuthTest } from './test-complete-auth-system.js';

// Auto-run setup when this file is imported
console.log('🚀 Setting up test users for Firebase authentication...');
console.log('This will create admin, institution, and student accounts.');
console.log('Run window.authTest.runComplete() in browser console to start.');

// Make setup available globally
if (typeof window !== 'undefined') {
  window.setupTestUsers = async () => {
    console.log('🔧 Starting automated test user setup...');
    try {
      const results = await runCompleteAuthTest();
      console.log('✅ Test user setup complete!');
      return results;
    } catch (error) {
      console.error('❌ Test user setup failed:', error);
      throw error;
    }
  };

  // Auto-display instructions
  console.log('\n📋 QUICK SETUP INSTRUCTIONS:');
  console.log('1. Make sure Firebase Authentication is enabled');
  console.log('2. Run: window.setupTestUsers()');
  console.log('3. Or run: window.authTest.runComplete()');
  console.log('\n🔐 Test Credentials will be generated for:');
  console.log('- 1 Admin account');
  console.log('- 3 Institution accounts (MIT, Stanford, IIT Delhi)');
  console.log('- 6 Student accounts (2 per institution)');
  console.log('\nSee FIREBASE_TEST_CREDENTIALS.md for complete details.');
}