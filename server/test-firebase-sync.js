#!/usr/bin/env node

/**
 * Test script for Firebase to Supabase sync functionality
 * Run with: node server/test-firebase-sync.js
 */

import './env.js';
import { 
  fullFirebaseSync, 
  syncFirebaseUsersToSupabase, 
  syncFirebaseInstitutionsToSupabase,
  isFirebaseAdminAvailable 
} from './services/firebase-sync.js';

async function testFirebaseSync() {
  console.log('🔥 Testing Firebase to Supabase Sync');
  console.log('=====================================\n');

  // Check if Firebase Admin SDK is available
  console.log('1. Checking Firebase Admin SDK availability...');
  const isAvailable = isFirebaseAdminAvailable();
  console.log(`   Firebase Admin SDK: ${isAvailable ? '✅ Available' : '❌ Not Available'}\n`);

  if (!isAvailable) {
    console.log('❌ Firebase Admin SDK is not configured.');
    console.log('   Please follow the setup guide in FIREBASE_ADMIN_SETUP.md');
    console.log('   Required environment variables:');
    console.log('   - FIREBASE_PROJECT_ID');
    console.log('   - FIREBASE_CLIENT_EMAIL');
    console.log('   - FIREBASE_PRIVATE_KEY');
    process.exit(1);
  }

  try {
    console.log('2. Testing user sync...');
    const userSyncResults = await syncFirebaseUsersToSupabase();
    console.log('   User sync results:', {
      processed: userSyncResults.processed,
      created: userSyncResults.created,
      updated: userSyncResults.updated,
      errors: userSyncResults.errors.length
    });

    if (userSyncResults.errors.length > 0) {
      console.log('   User sync errors:');
      userSyncResults.errors.forEach(error => {
        console.log(`   - ${error.email}: ${error.error}`);
      });
    }

    console.log('\n3. Testing institution sync...');
    const institutionSyncResults = await syncFirebaseInstitutionsToSupabase();
    console.log('   Institution sync results:', {
      processed: institutionSyncResults.processed,
      created: institutionSyncResults.created,
      updated: institutionSyncResults.updated,
      errors: institutionSyncResults.errors.length
    });

    if (institutionSyncResults.errors.length > 0) {
      console.log('   Institution sync errors:');
      institutionSyncResults.errors.forEach(error => {
        console.log(`   - ${error.email}: ${error.error}`);
      });
    }

    console.log('\n✅ Firebase sync test completed successfully!');
    console.log('\nSummary:');
    console.log(`- Users: ${userSyncResults.created} created, ${userSyncResults.updated} updated`);
    console.log(`- Institutions: ${institutionSyncResults.created} created, ${institutionSyncResults.updated} updated`);
    console.log(`- Total errors: ${userSyncResults.errors.length + institutionSyncResults.errors.length}`);

  } catch (error) {
    console.error('\n❌ Firebase sync test failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

// Run the test
testFirebaseSync().then(() => {
  console.log('\n🎉 Test completed. You can now use the sync functionality in the admin dashboard.');
  process.exit(0);
}).catch((error) => {
  console.error('\n💥 Test failed:', error);
  process.exit(1);
});