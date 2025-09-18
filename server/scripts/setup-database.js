#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

async function generateSetupScript() {
  console.log('🚀 Generating database setup script...');
  
  // Get list of migration files
  const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
    .filter(file => file.endsWith('.sql'))
    .sort();
  
  if (migrationFiles.length === 0) {
    console.log('📝 No migration files found.');
    return;
  }
  
  let combinedSQL = `-- SatyaPatra Academia Database Setup Script
-- Generated on ${new Date().toISOString()}
-- Run this script in your Supabase SQL Editor

-- Enable necessary extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

`;
  
  for (const filename of migrationFiles) {
    console.log(`📄 Adding ${filename}...`);
    
    const filePath = path.join(MIGRATIONS_DIR, filename);
    const content = fs.readFileSync(filePath, 'utf8');
    
    combinedSQL += `
-- ============================================================================
-- ${filename}
-- ============================================================================

${content}

`;
  }
  
  // Write the combined script
  const outputPath = path.join(__dirname, '..', 'database-setup.sql');
  fs.writeFileSync(outputPath, combinedSQL);
  
  console.log(`✅ Database setup script generated: ${outputPath}`);
  console.log(`
📋 Next steps:
1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Copy and paste the contents of database-setup.sql
4. Run the script to set up your database schema
5. Alternatively, run individual migration files in order

Migration files found:
${migrationFiles.map(f => `  - ${f}`).join('\n')}
`);
}

// Run if this script is executed directly
if (import.meta.url.startsWith('file://') && process.argv[1] && import.meta.url.includes(process.argv[1])) {
  await generateSetupScript();
}

export { generateSetupScript };