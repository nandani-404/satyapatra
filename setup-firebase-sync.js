#!/usr/bin/env node

/**
 * Setup script for Firebase to Supabase sync functionality
 * This script helps install dependencies and verify configuration
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🔥 Firebase to Supabase Sync Setup');
console.log('===================================\n');

// Check if firebase-admin is installed
console.log('1. Checking dependencies...');
try {
  const packageJson = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));
  const hasFirebaseAdmin = packageJson.dependencies && packageJson.dependencies['firebase-admin'];
  
  if (!hasFirebaseAdmin) {
    console.log('   Installing firebase-admin...');
    execSync('npm install firebase-admin@^12.0.0', { stdio: 'inherit' });
    console.log('   ✅ firebase-admin installed successfully');
  } else {
    console.log('   ✅ firebase-admin already installed');
  }
} catch (error) {
  console.error('   ❌ Failed to install firebase-admin:', error.message);
  process.exit(1);
}

// Check environment variables
console.log('\n2. Checking environment configuration...');
const envPath = join(__dirname, '.env');
if (!existsSync(envPath)) {
  console.log('   ❌ .env file not found');
  process.exit(1);
}

const envContent = readFileSync(envPath, 'utf8');
const requiredVars = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY'
];

const missingVars = [];
requiredVars.forEach(varName => {
  if (!envContent.includes(`${varName}=`) || envContent.includes(`${varName}=\n`) || envContent.includes(`${varName}=$`)) {
    missingVars.push(varName);
  }
});

if (missingVars.length > 0) {
  console.log('   ⚠️  Missing Firebase Admin SDK configuration:');
  missingVars.forEach(varName => {
    console.log(`      - ${varName}`);
  });
  console.log('\n   📖 Please follow the setup guide in FIREBASE_ADMIN_SETUP.md');
  console.log('      to configure Firebase Admin SDK credentials.');
} else {
  console.log('   ✅ All required environment variables are set');
}

// Test the configuration
console.log('\n3. Testing Firebase Admin SDK configuration...');
try {
  // Import and test the sync service
  const { isFirebaseAdminAvailable } = await import('./server/services/firebase-sync.js');
  const isAvailable = isFirebaseAdminAvailable();
  
  if (isAvailable) {
    console.log('   ✅ Firebase Admin SDK is properly configured');
    console.log('\n🎉 Setup completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Start your server: npm run server:dev');
    console.log('2. Go to Admin Dashboard → Institutions');
    console.log('3. Click "Sync Firebase" to sync your data');
    console.log('\nOptional: Run test sync with: node server/test-firebase-sync.js');
  } else {
    console.log('   ❌ Firebase Admin SDK configuration failed');
    console.log('   Please check your environment variables and try again');
  }
} catch (error) {
  console.log('   ❌ Configuration test failed:', error.message);
  console.log('   Please check the setup guide in FIREBASE_ADMIN_SETUP.md');
}

console.log('\n📚 Documentation:');
console.log('   - Setup Guide: FIREBASE_ADMIN_SETUP.md');
console.log('   - Test Script: node server/test-firebase-sync.js');
console.log('   - Admin Dashboard: http://localhost:5173/admin');