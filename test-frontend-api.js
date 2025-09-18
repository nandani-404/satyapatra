// Test script to verify frontend API configuration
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

async function testFrontendAPI() {
  try {
    console.log('🔐 Testing frontend API configuration...');
    
    // Sign in with Firebase
    const userCredential = await signInWithEmailAndPassword(auth, 'admin@satyapatra.edu', 'Admin@2024');
    const user = userCredential.user;
    const token = await user.getIdToken();
    
    console.log('✅ Firebase authentication successful');
    
    // Test with the same URL pattern the frontend uses
    const apiBase = process.env.VITE_API_BASE || 'http://localhost:8080';
    console.log('🌐 API Base URL:', apiBase);
    
    // Test institutions endpoint
    console.log('\n🏛️ Testing institutions endpoint...');
    const institutesResponse = await fetch(`${apiBase}/api/admin/institutes`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📊 Institutions response status:', institutesResponse.status);
    
    if (institutesResponse.ok) {
      const institutesData = await institutesResponse.json();
      console.log('✅ Institutions API successful');
      console.log('📋 Institutions found:', institutesData.data?.length || 0);
      console.log('📋 Institution names:', institutesData.data?.map(i => i.name) || []);
    } else {
      const errorText = await institutesResponse.text();
      console.error('❌ Institutions API failed');
      console.error('📊 Error response:', errorText.substring(0, 200));
    }

    // Test students endpoint
    console.log('\n👥 Testing students endpoint...');
    const studentsResponse = await fetch(`${apiBase}/api/admin/students`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📊 Students response status:', studentsResponse.status);
    
    if (studentsResponse.ok) {
      const studentsData = await studentsResponse.json();
      console.log('✅ Students API successful');
      console.log('📋 Students found:', studentsData.data?.length || 0);
      console.log('📋 Student names:', studentsData.data?.map(s => s.fullName) || []);
    } else {
      const errorText = await studentsResponse.text();
      console.error('❌ Students API failed');
      console.error('📊 Error response:', errorText.substring(0, 200));
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testFrontendAPI();