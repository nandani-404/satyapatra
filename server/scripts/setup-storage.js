#!/usr/bin/env node

import { supabaseAdmin } from '../utils/supabase.js';
import { initializeStorageBuckets, STORAGE_BUCKETS, FILE_CONFIGS } from '../utils/storage.js';

async function setupStorage() {
  console.log('🚀 Setting up Supabase Storage buckets...');
  
  if (!supabaseAdmin) {
    console.error('❌ Supabase client not initialized. Check your environment variables.');
    process.exit(1);
  }
  
  try {
    // Initialize storage buckets
    const results = await initializeStorageBuckets();
    
    console.log('\n📊 Storage setup results:');
    results.forEach(result => {
      if (result.success) {
        console.log(`✅ ${result.bucket}: Created successfully`);
      } else {
        console.log(`⚠️  ${result.bucket}: ${result.error}`);
      }
    });
    
    // List existing buckets to verify
    console.log('\n📋 Verifying storage buckets...');
    const { data: buckets, error: listError } = await supabaseAdmin.storage.listBuckets();
    
    if (listError) {
      console.warn('⚠️  Could not list buckets:', listError.message);
    } else {
      console.log('📦 Available buckets:');
      buckets.forEach(bucket => {
        const config = FILE_CONFIGS[bucket.id];
        console.log(`  - ${bucket.id} (${bucket.public ? 'public' : 'private'})${config ? ` - Max: ${Math.round(config.maxSize / 1024 / 1024)}MB` : ''}`);
      });
    }
    
    console.log('\n✨ Storage setup completed!');
    console.log(`
📋 Storage buckets configured:
  - ${STORAGE_BUCKETS.DOCUMENTS}: General document storage (private)
  - ${STORAGE_BUCKETS.CERTIFICATES}: Student certificates (private)
  - ${STORAGE_BUCKETS.PROFILE_IMAGES}: User profile images (public)
  - ${STORAGE_BUCKETS.INSTITUTE_DOCS}: Institute documents (private)

🔒 Security policies are configured in the database migration.
📝 File upload limits and types are enforced by the storage utility.
`);
    
  } catch (error) {
    console.error('❌ Storage setup failed:', error.message);
    process.exit(1);
  }
}

// Run setup
setupStorage();