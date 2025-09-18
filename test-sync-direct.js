#!/usr/bin/env node

/**
 * Direct test of sync functionality without authentication
 */

import './server/env.js';
import { 
  createInstitutionsFromUsers,
  getSimpleSyncStats,
  isSimpleSyncAvailable 
} from './server/services/simple-firebase-sync.js';
import { 
  isFirebaseAdminAvailable 
} from './server/services/firebase-sync.js';

async function testSyncDirect() {
  console.log('🔄 Testing Sync Functionality');
  console.log('==============================\n');

  // Check availability
  console.log('1. Checking sync availability...');
  const firebaseAvailable = isFirebaseAdminAvailable();
  const simpleSyncAvailable = isSimpleSyncAvailable();
  
  console.log(`   Firebase Admin SDK: ${firebaseAvailable ? '✅ Available' : '❌ Not Available'}`);
  console.log(`   Simple Sync: ${simpleSyncAvailable ? '✅ Available' : '❌ Not Available'}\n`);

  if (!simpleSyncAvailable) {
    console.log('❌ Simple sync not available. Check Supabase configuration.');
    process.exit(1);
  }

  // Get sync statistics
  console.log('2. Getting sync statistics...');
  try {
    const stats = await getSimpleSyncStats();
    console.log('   Sync Statistics:');
    console.log(`   - Total Users: ${stats.totalUsers}`);
    console.log(`   - Institute Users: ${stats.instituteUsers}`);
    console.log(`   - Institutions: ${stats.institutions}`);
    console.log(`   - Missing Institutions: ${stats.missingInstitutions}\n`);

    if (stats.missingInstitutions > 0) {
      console.log('3. Creating missing institutions...');
      const results = await createInstitutionsFromUsers();
      
      console.log('   Sync Results:');
      console.log(`   - Processed: ${results.processed}`);
      console.log(`   - Created: ${results.created}`);
      console.log(`   - Skipped: ${results.skipped}`);
      console.log(`   - Errors: ${results.errors.length}`);

      if (results.errors.length > 0) {
        console.log('\n   Errors:');
        results.errors.forEach(error => {
          console.log(`   - ${error.email}: ${error.error}`);
        });
      }

      console.log('\n✅ Simple sync completed successfully!');
    } else {
      console.log('3. No missing institutions found. All institute users already have institution records.');
    }

    // Get updated stats
    console.log('\n4. Final statistics...');
    const finalStats = await getSimpleSyncStats();
    console.log(`   - Total Institutions: ${finalStats.institutions}`);
    console.log(`   - Missing Institutions: ${finalStats.missingInstitutions}`);

  } catch (error) {
    console.error('\n❌ Sync test failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

// Run the test
testSyncDirect().then(() => {
  console.log('\n🎉 Sync test completed successfully!');
  console.log('You can now check the admin dashboard to see the institutions.');
  process.exit(0);
}).catch((error) => {
  console.error('\n💥 Test failed:', error);
  process.exit(1);
});