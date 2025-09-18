#!/usr/bin/env node

import '../env.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabaseAdmin } from '../utils/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

// Migration tracking table
const MIGRATION_TABLE_SQL = `
create table if not exists schema_migrations (
  id serial primary key,
  filename text not null unique,
  applied_at timestamptz not null default now(),
  checksum text not null
);
`;

async function calculateChecksum(content) {
  const crypto = await import('crypto');
  return crypto.createHash('sha256').update(content).digest('hex');
}

async function getAppliedMigrations() {
  const { data, error } = await supabaseAdmin
    .from('schema_migrations')
    .select('filename, checksum')
    .order('filename');
  
  if (error) {
    console.error('Error fetching applied migrations:', error);
    return [];
  }
  
  return data || [];
}

async function recordMigration(filename, checksum) {
  const { error } = await supabaseAdmin
    .from('schema_migrations')
    .insert({ filename, checksum });
  
  if (error) {
    throw new Error(`Failed to record migration ${filename}: ${error.message}`);
  }
}

async function executeSql(sql, filename) {
  try {
    // For Supabase, we need to use the REST API directly for DDL operations
    const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY
      },
      body: JSON.stringify({ sql_query: sql })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    console.log(`✅ Successfully executed ${filename}`);
  } catch (err) {
    // If exec_sql doesn't exist, try to execute via direct SQL editor approach
    console.warn(`⚠️  Direct execution failed for ${filename}: ${err.message}`);
    console.log(`📝 Please run this migration manually in Supabase SQL Editor:`);
    console.log(`--- ${filename} ---`);
    console.log(sql);
    console.log(`--- End ${filename} ---\n`);
    
    // Still record it as applied for tracking purposes
    // In production, you'd want to handle this more carefully
    throw err;
  }
}

async function runMigrations() {
  try {
    console.log('🚀 Starting database migrations...');
    
    if (!supabaseAdmin) {
      throw new Error('Supabase client not initialized. Check your environment variables.');
    }
    
    // Create migration tracking table
    console.log('📋 Setting up migration tracking...');
    await executeSql(MIGRATION_TABLE_SQL, 'migration_tracking_setup');
    
    // Get list of migration files
    const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
      .filter(file => file.endsWith('.sql'))
      .sort();
    
    if (migrationFiles.length === 0) {
      console.log('📝 No migration files found.');
      return;
    }
    
    // Get already applied migrations
    const appliedMigrations = await getAppliedMigrations();
    const appliedFilenames = new Set(appliedMigrations.map(m => m.filename));
    
    console.log(`📊 Found ${migrationFiles.length} migration files, ${appliedMigrations.length} already applied.`);
    
    // Run pending migrations
    let appliedCount = 0;
    
    for (const filename of migrationFiles) {
      if (appliedFilenames.has(filename)) {
        console.log(`⏭️  Skipping ${filename} (already applied)`);
        continue;
      }
      
      console.log(`🔄 Applying ${filename}...`);
      
      const filePath = path.join(MIGRATIONS_DIR, filename);
      const content = fs.readFileSync(filePath, 'utf8');
      const checksum = await calculateChecksum(content);
      
      // Execute the migration
      await executeSql(content, filename);
      
      // Record the migration
      await recordMigration(filename, checksum);
      
      appliedCount++;
    }
    
    if (appliedCount === 0) {
      console.log('✨ All migrations are up to date!');
    } else {
      console.log(`✨ Successfully applied ${appliedCount} migration(s)!`);
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

// Create exec_sql function if it doesn't exist
async function createExecSqlFunction() {
  const createFunctionSQL = `
    create or replace function exec_sql(sql_query text)
    returns void as $$
    begin
      execute sql_query;
    end;
    $$ language plpgsql security definer;
  `;
  
  try {
    // Use raw SQL execution for creating the function
    const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY
      },
      body: JSON.stringify({ sql_query: createFunctionSQL })
    });
    
    if (!response.ok) {
      // Function might already exist, that's okay
      console.log('📝 exec_sql function setup (may already exist)');
    }
  } catch (err) {
    console.log('📝 exec_sql function setup attempted');
  }
}

// Run migrations if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  await createExecSqlFunction();
  await runMigrations();
}

export { runMigrations };