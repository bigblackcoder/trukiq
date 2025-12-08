/**
 * Production Migration Runner
 * This script can be run in the browser console on the production site
 * 
 * Usage:
 * 1. Visit https://trukiq.fly.dev
 * 2. Sign in to your account
 * 3. Open browser console (F12)
 * 4. Copy and paste this entire script
 * 5. Press Enter
 */

(async function runMigration() {
  console.log('🚀 Starting TrukIQ Database Migration...');
  console.log('');
  
  try {
    // Step 1: Check migration status
    console.log('📋 Step 1: Checking migration status...');
    const statusResponse = await fetch('/api/ai/migrations', {
      method: 'GET',
      credentials: 'include'
    });
    
    const statusData = await statusResponse.json();
    console.log('Migration Status:', statusData);
    
    if (statusData.migration_complete) {
      console.log('✅ Migration already complete!');
      console.log('📊 Existing tables:', statusData.tables || 'N/A');
      return;
    }
    
    console.log('⚠️  Migration needed. Proceeding...');
    console.log('');
    
    // Step 2: Run migration
    console.log('📋 Step 2: Running migration...');
    const migrationResponse = await fetch('/api/ai/migrations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include'
    });
    
    const migrationData = await migrationResponse.json();
    console.log('');
    console.log('✅ Migration Result:', migrationData);
    
    if (migrationData.success) {
      console.log('');
      console.log('📊 Summary:');
      console.log('   Tables created:', migrationData.results?.tables_created?.length || 0);
      if (migrationData.results?.tables_created?.length > 0) {
        migrationData.results.tables_created.forEach((table, i) => {
          console.log(`   ${i + 1}. ${table}`);
        });
      }
      console.log('   Indexes created:', migrationData.results?.indexes_created?.length || 0);
      console.log('   Columns added:', migrationData.results?.columns_added?.length || 0);
      
      if (migrationData.results?.errors?.length > 0) {
        console.log('');
        console.log('⚠️  Warnings:', migrationData.results.errors.length);
        migrationData.results.errors.forEach((error, i) => {
          console.log(`   ${i + 1}. ${error}`);
        });
      }
      
      console.log('');
      console.log('✅ Migration completed successfully!');
      console.log('');
      console.log('🎯 Next Steps:');
      console.log('   1. Test critical user flows');
      console.log('   2. Verify app functionality');
      console.log('   3. Monitor for any issues');
    } else {
      console.error('❌ Migration failed:', migrationData.error || migrationData);
      console.log('');
      console.log('🔍 Troubleshooting:');
      console.log('   1. Check browser console for errors');
      console.log('   2. Verify you are signed in');
      console.log('   3. Check Fly.io logs: flyctl logs --app trukiq');
    }
  } catch (error) {
    console.error('❌ Error running migration:', error);
    console.log('');
    console.log('🔍 Troubleshooting:');
    console.log('   1. Make sure you are signed in');
    console.log('   2. Check network tab for failed requests');
    console.log('   3. Verify app is accessible at https://trukiq.fly.dev');
  }
})();

