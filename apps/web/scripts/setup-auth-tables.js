#!/usr/bin/env node
/**
 * Setup Auth Tables Script
 * 
 * Creates the auth tables required for authentication to work.
 * This MUST be run before users can log in.
 * 
 * Usage:
 *   node scripts/setup-auth-tables.js
 * 
 * Requires:
 *   - DATABASE_URL environment variable (from .env file)
 */

import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFile } from 'fs/promises';

// Load .env file manually
async function loadEnv() {
  try {
    const envPath = join(__dirname, '..', '.env');
    const envContent = await readFile(envPath, 'utf-8');
    const lines = envContent.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').trim();
          process.env[key.trim()] = value;
        }
      }
    }
  } catch (error) {
    // .env file might not exist, that's okay if env vars are set another way
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function setupAuthTables() {
  // Load .env file first
  await loadEnv();
  
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('❌ DATABASE_URL environment variable is required!');
    console.error('\nMake sure you have a .env file with DATABASE_URL set.');
    process.exit(1);
  }

  console.log('🔧 Setting up auth tables...\n');

  try {
    const sql = neon(databaseUrl);
    
    // Read the SQL file
    const sqlFile = join(__dirname, 'create-auth-tables.sql');
    const sqlContent = readFileSync(sqlFile, 'utf-8');
    
    // Split by semicolons and execute each statement
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const statement of statements) {
      try {
        await sql(statement);
        successCount++;
      } catch (error) {
        // Ignore "already exists" errors
        if (error.message.includes('already exists') || 
            error.message.includes('duplicate')) {
          successCount++;
        } else {
          console.error(`⚠️  Error executing statement: ${error.message}`);
          errorCount++;
        }
      }
    }
    
    console.log(`✅ Auth tables setup complete!`);
    console.log(`   Successful: ${successCount}`);
    if (errorCount > 0) {
      console.log(`   Errors: ${errorCount}`);
    }
    console.log('\n📋 Tables created:');
    console.log('   - auth_users');
    console.log('   - auth_accounts');
    console.log('   - auth_sessions');
    console.log('   - auth_verification_token');
    console.log('   - users (if not exists)');
    console.log('   - truck_profiles (if not exists)');
    console.log('   - telemetry_logs (if not exists)');
    console.log('   - weight_calculations (if not exists)');
    console.log('\n✅ You can now try logging in!');
    
  } catch (error) {
    console.error('❌ Failed to setup auth tables:', error.message);
    process.exit(1);
  }
}

setupAuthTables();

