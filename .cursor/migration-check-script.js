/**
 * Migration Verification Script
 * Run this in browser console after migration to verify everything worked
 */

(async function verifyMigration() {
  console.log('🔍 Verifying database migration...\n');

  // Step 1: Check migration status
  console.log('1️⃣ Checking migration status...');
  try {
    const statusRes = await fetch('/api/ai/migrations');
    const statusData = await statusRes.json();
    
    if (statusData.migration_complete) {
      console.log('✅ Migration is complete!');
      console.log('   Existing tables:', statusData.existing_tables?.length || 0);
      console.log('   Missing tables:', statusData.missing_tables?.length || 0);
    } else {
      console.log('⚠️  Migration incomplete');
      console.log('   Missing tables:', statusData.missing_tables);
      console.log('   Run migration first!');
      return;
    }
  } catch (error) {
    console.error('❌ Error checking status:', error);
    return;
  }

  // Step 2: Test critical API endpoints
  console.log('\n2️⃣ Testing API endpoints...');
  
  const endpoints = [
    { name: 'Trucks', url: '/api/trucks' },
    { name: 'Feed', url: '/api/ai/feed' },
    { name: 'Profile', url: '/api/user/profile' },
    { name: 'Subscription', url: '/api/subscription/plan' },
  ];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint.url);
      const data = await res.json();
      
      if (res.ok || (res.status === 401 && endpoint.name === 'Trucks')) {
        console.log(`✅ ${endpoint.name}: Working`);
      } else {
        console.log(`⚠️  ${endpoint.name}: ${res.status} - ${data.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.log(`❌ ${endpoint.name}: Error - ${error.message}`);
    }
  }

  // Step 3: Check user profile columns
  console.log('\n3️⃣ Checking user profile...');
  try {
    const profileRes = await fetch('/api/user/profile');
    if (profileRes.ok) {
      const profileData = await profileRes.json();
      console.log('✅ Profile API working');
      console.log('   User data:', {
        hasRole: !!profileData.operation_type,
        hasCompany: !!profileData.company_name,
        hasFleetSize: typeof profileData.fleet_size !== 'undefined',
      });
    } else {
      const errorData = await profileRes.json();
      console.log('⚠️  Profile API error:', errorData.error || 'Unknown');
      if (profileRes.status === 500) {
        console.log('   💡 Run user profile migration: /run-migration.html');
      }
    }
  } catch (error) {
    console.log('❌ Profile check error:', error.message);
  }

  console.log('\n✅ Verification complete!');
  console.log('If all checks passed, your app is ready to use! 🎉');
})();


