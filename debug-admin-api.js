import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import dotenv from 'dotenv';

dotenv.config();

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

async function testAdminAPI() {
  try {
    console.log('🔐 Signing in as admin...');
    
    // Sign in with Firebase
    const userCredential = await signInWithEmailAndPassword(auth, 'admin@satyapatra.edu', 'Admin@2024');
    const user = userCredential.user;
    
    console.log('✅ Firebase login successful');
    console.log('📧 Admin email:', user.email);
    console.log('🆔 User ID:', user.uid);
    
    // Get ID token
    const token = await user.getIdToken();
    console.log('🎫 Got ID token (length):', token.length);
    
    // Test the API endpoint
    console.log('\n🔄 Testing admin API endpoint...');
    
    const response = await fetch('http://localhost:8080/api/admin/institutes', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📊 Response status:', response.status);
    console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('📊 Response body (first 500 chars):', responseText.substring(0, 500));
    
    if (response.ok) {
      try {
        const data = JSON.parse(responseText);
        console.log('✅ API response successful');
        console.log('📋 Data:', data);
      } catch (parseError) {
        console.error('❌ Failed to parse JSON:', parseError.message);
      }
    } else {
      console.error('❌ API request failed');
      if (responseText.includes('<!doctype') || responseText.includes('<html')) {
        console.error('🚨 Server returned HTML instead of JSON - likely a routing or CORS issue');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAdminAPI();