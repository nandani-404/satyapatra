// Test Firebase Authentication
import { authService } from './services/authService';

// Test signup
async function testSignup() {
  try {
    console.log('Testing Firebase signup...');
    const result = await authService.signUp('test@example.com', 'password123', {
      displayName: 'Test User'
    });
    console.log('Signup successful:', result);
  } catch (error) {
    console.error('Signup failed:', error.message);
  }
}

// Test signin
async function testSignin() {
  try {
    console.log('Testing Firebase signin...');
    const result = await authService.signIn('test@example.com', 'password123');
    console.log('Signin successful:', result);
  } catch (error) {
    console.error('Signin failed:', error.message);
  }
}

// Test signout
async function testSignout() {
  try {
    console.log('Testing Firebase signout...');
    const result = await authService.signOut();
    console.log('Signout successful:', result);
  } catch (error) {
    console.error('Signout failed:', error.message);
  }
}

// Test password reset
async function testPasswordReset() {
  try {
    console.log('Testing Firebase password reset...');
    const result = await authService.resetPassword('test@example.com');
    console.log('Password reset successful:', result);
  } catch (error) {
    console.error('Password reset failed:', error.message);
  }
}

// Run tests
export async function runFirebaseAuthTests() {
  console.log('=== Firebase Auth Tests ===');
  
  await testSignup();
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  await testSignin();
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  await testPasswordReset();
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  await testSignout();
  
  console.log('=== Tests Complete ===');
}

// Auto-run tests if this file is imported
if (typeof window !== 'undefined') {
  window.runFirebaseAuthTests = runFirebaseAuthTests;
  console.log('Firebase auth tests available. Run window.runFirebaseAuthTests() in console.');
}