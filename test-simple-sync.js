import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBsLW2aDswXtvZ2qrCoOVaTkHhStC1fWTg",
  authDomain: "sell-fe76f.firebaseapp.com",
  projectId: "sell-fe76f",
  storageBucket: "sell-fe76f.firebasestorage.app",
  messagingSenderId: "692404408011",
  appId: "1:692404408011:web:f61db4b0508715a7ff954e",
  measurementId: "G-DXYGWDC17K"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

async function testSimpleSync() {
  try {
    console.log('🔐 Logging in as admin...');
    
    // Login as admin
    const userCredential = await signInWithEmailAndPassword(
      auth, 
      'admin@satyapatra.edu', 
      'Admin@2024'
    );
    
    const user = userCredential.user;
    const token = await user.getIdToken();
    
    console.log('✅ Admin login successful');
    console.log('📧 Admin email:', user.email);
    
    // Since Firebase Admin SDK has permission issues, let's test the fallback
    console.log('\n🔄 Testing simple sync (should work without Firebase Admin permissions)...');
    
    const syncResponse = await fetch('http://localhost:8080/api/admin/sync/firebase', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ syncType: 'simple' })
    });
    
    const syncResult = await syncResponse.json();
    
    if (syncResponse.ok) {
      console.log('✅ Simple sync completed successfully!');
      console.log('📊 Sync results:', JSON.stringify(syncResult, null, 2));
    } else {
      console.error('❌ Simple sync failed:', syncResult.error);
      console.error('Details:', syncResult.details || syncResult.message);
      
      // If it's a permission error, let's try the fallback approach
      if (syncResult.error?.includes('Forbidden') || syncResult.error?.includes('permission')) {
        console.log('\n🔄 Trying full sync (should fallback to simple sync)...');
        
        const fallbackResponse = await fetch('http://localhost:8080/api/admin/sync/firebase', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ syncType: 'full' })
        });
        
        const fallbackResult = await fallbackResponse.json();
        
        if (fallbackResponse.ok) {
          console.log('✅ Fallback sync completed successfully!');
          console.log('📊 Fallback results:', JSON.stringify(fallbackResult, null, 2));
        } else {
          console.error('❌ Fallback sync also failed:', fallbackResult.error);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testSimpleSync();