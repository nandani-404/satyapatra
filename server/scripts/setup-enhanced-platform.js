#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from project root
dotenv.config({ path: path.join(__dirname, '../../.env') });

import { createClient } from '@supabase/supabase-js';

async function setupEnhancedPlatform() {
  console.log('🚀 Setting up Enhanced SatyaPatra Academia Platform...\n');
  
  // Debug environment variables
  console.log('Environment check:');
  console.log('  SUPABASE_URL:', process.env.SUPABASE_URL ? 'Set' : 'Missing');
  console.log('  SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Set' : 'Missing');
  
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Supabase environment variables not found.');
    console.log('Required environment variables:');
    console.log('  - SUPABASE_URL');
    console.log('  - SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  
  // Create Supabase client
  const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
  
  try {
    // Step 1: Generate database setup script
    console.log('📋 Step 1: Generating database setup script...');
    
    const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');
    const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
      .filter(file => file.endsWith('.sql'))
      .sort();
    
    if (migrationFiles.length === 0) {
      console.log('⚠️  No migration files found.');
    } else {
      let combinedSQL = `-- SatyaPatra Academia Enhanced Database Setup
-- Generated on ${new Date().toISOString()}
-- Run this script in your Supabase SQL Editor

-- Enable necessary extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

`;
      
      for (const filename of migrationFiles) {
        const filePath = path.join(MIGRATIONS_DIR, filename);
        const content = fs.readFileSync(filePath, 'utf8');
        
        combinedSQL += `
-- ============================================================================
-- ${filename}
-- ============================================================================

${content}

`;
      }
      
      const outputPath = path.join(__dirname, '..', 'database-setup.sql');
      fs.writeFileSync(outputPath, combinedSQL);
      
      console.log(`✅ Database setup script generated: ${outputPath}`);
      console.log(`   Migration files included: ${migrationFiles.join(', ')}`);
    }
    
    // Step 2: Test database connection
    console.log('\n🔍 Step 2: Testing database connection...');
    
    const { data: testData, error: testError } = await supabaseAdmin
      .from('users')
      .select('count')
      .limit(1);
    
    if (testError) {
      console.log('⚠️  Database connection test failed:', testError.message);
      console.log('   This might be expected if migrations haven\'t been run yet.');
    } else {
      console.log('✅ Database connection successful');
    }
    
    // Step 3: Setup storage buckets
    console.log('\n📦 Step 3: Setting up storage buckets...');
    
    const buckets = [
      { id: 'documents', name: 'documents', public: false },
      { id: 'certificates', name: 'certificates', public: false },
      { id: 'profile-images', name: 'profile-images', public: true },
      { id: 'institute-docs', name: 'institute-docs', public: false }
    ];
    
    try {
      for (const bucket of buckets) {
        try {
          const { data, error } = await supabaseAdmin.storage.createBucket(bucket.id, {
            public: bucket.public,
            fileSizeLimit: 10485760, // 10MB
            allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
          });
          
          if (error && !error.message.includes('already exists')) {
            console.log(`⚠️  Storage bucket '${bucket.id}': ${error.message}`);
          } else {
            console.log(`✅ Storage bucket '${bucket.id}': Ready`);
          }
        } catch (err) {
          console.log(`⚠️  Storage bucket '${bucket.id}': ${err.message}`);
        }
      }
    } catch (storageError) {
      console.log('⚠️  Storage setup encountered issues:', storageError.message);
      console.log('   Storage buckets may need to be created manually.');
    }
    
    // Step 4: Verify setup
    console.log('\n🔍 Step 4: Verifying setup...');
    
    try {
      const { data: buckets } = await supabaseAdmin.storage.listBuckets();
      console.log(`✅ Storage verification: ${buckets?.length || 0} buckets available`);
    } catch (err) {
      console.log('⚠️  Storage verification failed:', err.message);
    }
    
    // Step 5: Generate summary
    console.log('\n✨ Setup Summary:');
    console.log('================');
    console.log('');
    console.log('📋 Database Setup:');
    console.log('  1. Run the generated database-setup.sql in Supabase SQL Editor');
    console.log('  2. This will create all tables, indexes, triggers, and RLS policies');
    console.log('  3. Enhanced audit logging and file metadata tables included');
    console.log('');
    console.log('📦 Storage Setup:');
    console.log('  - documents: General file storage (private)');
    console.log('  - certificates: Student certificates (private)');
    console.log('  - profile-images: User avatars (public)');
    console.log('  - institute-docs: Institute documents (private)');
    console.log('');
    console.log('🔧 Next Steps:');
    console.log('  1. Execute database-setup.sql in Supabase SQL Editor');
    console.log('  2. Verify storage buckets in Supabase Dashboard > Storage');
    console.log('  3. Test file uploads using the storage utilities');
    console.log('  4. Review audit logging in enhanced_audit_logs table');
    console.log('');
    console.log('📚 Key Features Added:');
    console.log('  ✅ Enhanced database schema with file metadata');
    console.log('  ✅ Comprehensive audit logging system');
    console.log('  ✅ Secure file storage with RLS policies');
    console.log('  ✅ Automated triggers for timestamp updates');
    console.log('  ✅ System configuration management');
    console.log('  ✅ Notification queue for automated workflows');
    console.log('');
    console.log('🛡️  Security Features:');
    console.log('  ✅ Row Level Security (RLS) on all tables');
    console.log('  ✅ Role-based file access policies');
    console.log('  ✅ Audit trail for all operations');
    console.log('  ✅ File validation and virus scanning support');
    console.log('');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

// Run setup
setupEnhancedPlatform();