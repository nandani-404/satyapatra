import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';

dotenv.config();

console.log('🔧 Verifying Firebase admin claims...');

// Initialize Firebase Admin SDK
let adminApp;
let adminAuth;

try {
  adminApp = initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID || "sell-fe76f",
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
    projectId: process.env.FIREBASE_PROJECT_ID || "sell-fe76f"
  });

  adminAuth = getAuth(adminApp);
  console.log('✅ Firebase Admin SDK initialized successfully');
} catch (error) {
  console.error('❌ Firebase Admin SDK initialization failed:', error.message);
  process.exit(1);
}

async function verifyAndSetAdminClaims() {
  try {
    const adminEmail = 'admin@satyapatra.edu';
    
    // Get user by email
    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(adminEmail);
      console.log(`✅ Found Firebase user: ${userRecord.email}`);
      console.log(`   - UID: ${userRecord.uid}`);
      console.log(`   - Disabled: ${userRecord.disabled}`);
      console.log(`   - Email Verified: ${userRecord.emailVerified}`);
    } catch (error) {
      console.error(`❌ Firebase user ${adminEmail} not found:`, error.message);
      return;
    }

    // Check current custom claims
    const currentClaims = userRecord.customClaims || {};
    console.log('📋 Current custom claims:', JSON.stringify(currentClaims, null, 2));

    // Set admin claims if not present or incorrect
    const requiredClaims = {
      role: 'ADMIN',
      userType: 'admin',
      isAdmin: true
    };

    const needsUpdate = 
      currentClaims.role !== requiredClaims.role ||
      currentClaims.userType !== requiredClaims.userType ||
      currentClaims.isAdmin !== requiredClaims.isAdmin;

    if (needsUpdate) {
      console.log('🔄 Setting admin custom claims...');
      await adminAuth.setCustomUserClaims(userRecord.uid, requiredClaims);
      console.log('✅ Admin custom claims set successfully');
      
      // Verify the claims were set
      const updatedUser = await adminAuth.getUser(userRecord.uid);
      console.log('📋 Updated custom claims:', JSON.stringify(updatedUser.customClaims, null, 2));
    } else {
      console.log('✅ Admin custom claims are already correct');
    }

    // Test token generation (this would be done by the client)
    console.log('\n🔑 To test authentication, the client needs to:');
    console.log('1. Sign in with Firebase Auth using the admin credentials');
    console.log('2. Get the ID token from the signed-in user');
    console.log('3. Use that token in the Authorization header as "Bearer <token>"');
    
    return userRecord;

  } catch (error) {
    console.error('❌ Error verifying admin claims:', error.message);
    throw error;
  }
}

verifyAndSetAdminClaims()
  .then(() => {
    console.log('\n✅ Admin claims verification complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Admin claims verification failed:', error.message);
    process.exit(1);
  });