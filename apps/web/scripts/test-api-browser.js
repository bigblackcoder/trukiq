/**
 * Browser-based API Endpoint Testing Script
 * 
 * Copy and paste this entire script into your browser console
 * while signed in to http://localhost:3001
 * 
 * This will test all API endpoints and show results in the console.
 */

(async function testAllEndpoints() {
  console.log('🧪 Testing TrukIQ API Endpoints...\n');
  console.log('='.repeat(60));
  
  const BASE_URL = window.location.origin;
  const results = {
    passed: [],
    failed: [],
    errors: []
  };

  const endpoints = [
    // Core endpoints
    { method: 'GET', path: '/api/trucks', name: 'List Trucks' },
    { method: 'GET', path: '/api/telemetry/1', name: 'Get Telemetry' },
    { method: 'GET', path: '/api/teams', name: 'List Teams' },
    { method: 'GET', path: '/api/fuel?truck_id=1', name: 'Get Fuel Data' },
    { method: 'GET', path: '/api/weather?lat=40.7128&lng=-74.0060', name: 'Get Weather' },
    { method: 'POST', path: '/api/weight-calculator', name: 'Weight Calculator', data: { cargo_weight: 10000 } },
    
    // AI endpoints
    { method: 'GET', path: '/api/ai/predictions', name: 'List Predictions' },
    { method: 'GET', path: '/api/ai/feed', name: 'AI Feed' },
    { method: 'GET', path: '/api/ai/insights/summary', name: 'Insights Summary' },
    { method: 'GET', path: '/api/ai/insights/goals', name: 'Insights Goals' },
    { method: 'GET', path: '/api/ai/insights/export', name: 'Export Insights' },
    { method: 'GET', path: '/api/ai/network/corridors?origin_region=CA&destination_region=TX', name: 'Network Corridors' },
    { method: 'GET', path: '/api/ai/notifications', name: 'Get Notifications' },
    { method: 'GET', path: '/api/ai/notifications/preferences', name: 'Notification Preferences' },
    { method: 'GET', path: '/api/ai/settings', name: 'Get AI Settings' },
    { method: 'GET', path: '/api/ai/settings/network', name: 'Get Network Settings' },
    
    // Other endpoints
    { method: 'GET', path: '/api/onboarding', name: 'Get Onboarding' },
    { method: 'GET', path: '/api/demo-data', name: 'Get Demo Data' },
    { method: 'GET', path: '/api/manifest', name: 'Get Manifest' },
  ];

  for (const endpoint of endpoints) {
    try {
      const url = `${BASE_URL}${endpoint.path}`;
      const options = {
        method: endpoint.method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      };

      if (endpoint.data) {
        options.body = JSON.stringify(endpoint.data);
      }

      const startTime = performance.now();
      const response = await fetch(url, options);
      const endTime = performance.now();
      const duration = Math.round(endTime - startTime);

      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      const result = {
        name: endpoint.name,
        path: endpoint.path,
        status: response.status,
        ok: response.ok,
        duration: `${duration}ms`,
        data: data
      };

      if (response.ok) {
        console.log(`✅ ${endpoint.name} (${endpoint.path}): ${response.status} - ${duration}ms`);
        results.passed.push(result);
      } else if (response.status === 401) {
        console.log(`⚠️  ${endpoint.name} (${endpoint.path}): ${response.status} - Auth required`);
        results.failed.push({ ...result, reason: 'Authentication required' });
      } else if (response.status === 404) {
        console.log(`⚠️  ${endpoint.name} (${endpoint.path}): ${response.status} - Not found`);
        results.failed.push({ ...result, reason: 'Not found' });
      } else {
        console.log(`❌ ${endpoint.name} (${endpoint.path}): ${response.status} - ${duration}ms`);
        results.failed.push(result);
      }
    } catch (error) {
      console.log(`❌ ${endpoint.name} (${endpoint.path}): Error - ${error.message}`);
      results.errors.push({
        name: endpoint.name,
        path: endpoint.path,
        error: error.message
      });
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Results Summary');
  console.log('='.repeat(60));
  console.log(`✅ Passed: ${results.passed.length}`);
  console.log(`❌ Failed: ${results.failed.length}`);
  console.log(`⚠️  Errors: ${results.errors.length}`);
  console.log(`📈 Total: ${endpoints.length}`);
  console.log(`📊 Success Rate: ${Math.round((results.passed.length / endpoints.length) * 100)}%`);

  if (results.failed.length > 0) {
    console.log('\n❌ Failed Endpoints:');
    results.failed.forEach(f => {
      console.log(`   - ${f.name} (${f.path}): ${f.status} ${f.reason || ''}`);
      if (f.data && f.data.error) {
        console.log(`     Error: ${f.data.error}`);
      }
    });
  }

  if (results.errors.length > 0) {
    console.log('\n⚠️  Errors:');
    results.errors.forEach(e => {
      console.log(`   - ${e.name} (${e.path}): ${e.error}`);
    });
  }

  if (results.passed.length > 0) {
    console.log('\n✅ Working Endpoints:');
    results.passed.forEach(p => {
      console.log(`   - ${p.name} (${p.path}) - ${p.duration}`);
    });
  }

  // Store results globally for inspection
  window.apiTestResults = results;
  console.log('\n💡 Tip: Check window.apiTestResults for detailed results');
  
  return results;
})();

