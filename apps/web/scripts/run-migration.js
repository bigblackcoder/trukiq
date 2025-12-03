#!/usr/bin/env node
/**
 * Helper script to run database migration
 * Story 1.1: Database Schema Migration
 * 
 * Usage:
 *   node scripts/run-migration.js
 * 
 * Requires:
 *   - DATABASE_URL environment variable
 *   - AUTH_SECRET environment variable
 *   - Server running on localhost:3001 (or set PORT env var)
 */

const http = require('http');

const PORT = process.env.PORT || 3001;
const BASE_URL = `http://localhost:${PORT}`;

async function checkMigrationStatus() {
  return new Promise((resolve, reject) => {
    const req = http.get(`${BASE_URL}/api/ai/migrations`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          reject(new Error(`Failed to parse response: ${e.message}`));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

async function runMigration() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({});
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(`${BASE_URL}/api/ai/migrations`, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          reject(new Error(`Failed to parse response: ${e.message}`));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log('🔍 Checking migration status...\n');

  try {
    // Check status first
    const statusResult = await checkMigrationStatus();
    
    if (statusResult.status === 401) {
      console.error('❌ Authentication required!');
      console.error('\nTo run the migration:');
      console.error('1. Start the dev server: npm run dev');
      console.error('2. Sign in to the app in your browser');
      console.error('3. Copy your session cookie');
      console.error('4. Run: curl -X POST http://localhost:3001/api/ai/migrations -H "Cookie: your-cookie"');
      console.error('\nOr use the browser developer tools to make the POST request.');
      process.exit(1);
    }

    if (statusResult.status === 200) {
      const { migration_complete, existing_tables, missing_tables, user_columns_added } = statusResult.data;
      
      console.log('📊 Migration Status:');
      console.log(`   Complete: ${migration_complete ? '✅ Yes' : '❌ No'}`);
      console.log(`   Existing tables: ${existing_tables.length}/7`);
      console.log(`   Missing tables: ${missing_tables.length}`);
      console.log(`   User columns: ${user_columns_added.length}/3`);
      
      if (migration_complete) {
        console.log('\n✅ Migration already complete!');
        process.exit(0);
      }

      if (missing_tables.length > 0) {
        console.log(`\n⚠️  Missing tables: ${missing_tables.join(', ')}`);
        console.log('\n🚀 Running migration...\n');
        
        const migrationResult = await runMigration();
        
        if (migrationResult.status === 200 && migrationResult.data.success) {
          console.log('✅ Migration completed successfully!');
          console.log(`   Tables created: ${migrationResult.data.results.tables_created.length}`);
          console.log(`   Indexes created: ${migrationResult.data.results.indexes_created.length}`);
          console.log(`   Columns added: ${migrationResult.data.results.columns_added.length}`);
          
          if (migrationResult.data.results.errors.length > 0) {
            console.log(`\n⚠️  Warnings: ${migrationResult.data.results.errors.length}`);
            migrationResult.data.results.errors.forEach(err => {
              console.log(`   - ${err}`);
            });
          }
        } else {
          console.error('❌ Migration failed!');
          console.error(migrationResult.data);
          process.exit(1);
        }
      }
    }
  } catch (error) {
    if (error.message.includes('ECONNREFUSED')) {
      console.error('❌ Cannot connect to server!');
      console.error(`\nMake sure the dev server is running on port ${PORT}:`);
      console.error('   npm run dev');
      process.exit(1);
    }
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();

