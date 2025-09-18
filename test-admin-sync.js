import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import fetch from 'node-fetch';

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

async function testAdminSync() {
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
    
    // Check sync status first
    console.log('\n📊 Checking sync status...');
    const statusResponse = await fetch('http://localhost:8080/api/admin/sync/status', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (statusResponse.ok) {
      const statusResult = await statusResponse.json();
      console.log('✅ Sync status:', JSON.stringify(statusResult.data, null, 2));
      
      // Perform sync if Firebase is available
      if (statusResult.data.firebaseAvailable) {
        console.log('\n🔄 Performing full Firebase sync...');
        
        const syncResponse = await fetch('http://localhost:8080/api/admin/sync/firebase', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ syncType: 'full' })
        });
        
        const syncResult = await syncResponse.json();
        
        if (syncResponse.ok) {
          console.log('✅ Sync completed successfully!');
          console.log('📊 Sync results:', JSON.stringify(syncResult.data, null, 2));
        } else {
          console.error('❌ Sync failed:', syncResult.error);
          console.error('Details:', syncResult.details);
        }
      } else if (statusResult.data.simpleSyncAvailable) {
        console.log('\n🔄 Performing simple sync (Firebase Admin not available)...');
        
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
          console.log('📊 Sync results:', JSON.stringify(syncResult.data, null, 2));
        } else {
          console.error('❌ Simple sync failed:', syncResult.error);
          console.error('Details:', syncResult.details);
        }
      } else {
        console.log('⚠️ No sync options available');
      }
      
    } else {
      const statusError = await statusResponse.json();
      console.error('❌ Failed to get sync status:', statusError.error);
    }
    
    // Check institutions after sync
    console.log('\n🏫 Checking institutions...');
    const institutesResponse = await fetch('http://localhost:8080/api/admin/institutes', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (institutesResponse.ok) {
      const institutesResult = await institutesResponse.json();
      console.log('✅ Institutions found:', institutesResult.data.length);
      
      if (institutesResult.data.length > 0) {
        console.log('📋 Sample institutions:');
        institutesResult.data.slice(0, 3).forEach(inst => {
          console.log(`  - ${inst.name} (${inst.code}) - ${inst.status}`);
        });
      }
    } else {
      const institutesError = await institutesResponse.json();
      console.error('❌ Failed to get institutions:', institutesError.error);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAdminSync();