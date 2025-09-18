// Test Firebase connection and authentication setup
import { auth, db } from './lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';

// Test Firebase connection
export function testFirebaseConnection() {
  console.log('🔥 Testing Firebase connection...');
  
  // Check if Firebase is initialized
  if (auth && db) {
    console.log('✅ Firebase initialized successfully');
    console.log('📧 Auth domain:', auth.config.authDomain);
    console.log('🗂️ Project ID:', auth.config.projectId);
    return true;
  } else {
    console.error('❌ Firebase initialization failed');
    return false;
  }
}

// Test user registration
export async function testUserRegistration(email = 'test@example.com', password = 'testpassword123') {
  try {
    console.log('🔐 Testing user registration...');
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    console.log('✅ User registered successfully:', userCredential.user.email);
    return userCredential.user;
  } catch (error) {
    console.error('❌ Registration failed:', error.code, error.message);
    
    // Handle specific errors
    if (error.code === 'auth/email-already-in-use') {
      console.log('ℹ️ Email already exists, trying to sign in instead...');
      return await testUserLogin(email, password);
    }
    
    throw error;
  }
}

// Test user login
export async function testUserLogin(email = 'test@example.com', password = 'testpassword123') {
  try {
    console.log('🔑 Testing user login...');
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log('✅ User logged in successfully:', userCredential.user.email);
    return userCredential.user;
  } catch (error) {
    console.error('❌ Login failed:', error.code, error.message);
    throw error;
  }
}

// Test user logout
export async function testUserLogout() {
  try {
    console.log('🚪 Testing user logout...');
    await signOut(auth);
    console.log('✅ User logged out successfully');
    return true;
  } catch (error) {
    console.error('❌ Logout failed:', error.code, error.message);
    throw error;
  }
}

// Run all tests
export async function runAllFirebaseTests() {
  console.log('🧪 Starting Firebase Authentication Tests...\n');
  
  try {
    // Test 1: Connection
    const connectionOk = testFirebaseConnection();
    if (!connectionOk) return;
    
    console.log('\n');
    
    // Test 2: Registration
    const user = await testUserRegistration();
    
    console.log('\n');
    
    // Test 3: Logout
    await testUserLogout();
    
    console.log('\n');
    
    // Test 4: Login
    await testUserLogin();
    
    console.log('\n');
    
    // Test 5: Final logout
    await testUserLogout();
    
    console.log('\n🎉 All Firebase tests completed successfully!');
    
  } catch (error) {
    console.error('\n💥 Firebase test failed:', error);
    
    // Provide helpful error messages
    if (error.code === 'auth/configuration-not-found') {
      console.log('\n💡 Solution: Make sure Firebase Authentication is enabled in your Firebase Console');
    } else if (error.code === 'auth/unauthorized-domain') {
      console.log('\n💡 Solution: Add your domain to authorized domains in Firebase Console');
    } else if (error.code === 'auth/operation-not-allowed') {
      console.log('\n💡 Solution: Enable Email/Password authentication in Firebase Console');
    }
  }
}

// Make functions available globally for testing
if (typeof window !== 'undefined') {
  window.testFirebase = {
    connection: testFirebaseConnection,
    register: testUserRegistration,
    login: testUserLogin,
    logout: testUserLogout,
    runAll: runAllFirebaseTests
  };
  
  console.log('🔧 Firebase test functions available:');
  console.log('- window.testFirebase.connection()');
  console.log('- window.testFirebase.register()');
  console.log('- window.testFirebase.login()');
  console.log('- window.testFirebase.logout()');
  console.log('- window.testFirebase.runAll()');
}