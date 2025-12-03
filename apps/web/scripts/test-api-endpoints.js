#!/usr/bin/env node
/**
 * API Endpoint Testing Script
 * Tests all TrukIQ API endpoints systematically
 * 
 * Usage:
 *   node scripts/test-api-endpoints.js
 * 
 * Requires:
 *   - Server running on localhost:3001 (or set PORT env var)
 *   - Authentication (sign in to app first, then provide cookie)
 */

const http = require('http');

const PORT = process.env.PORT || 3001;
const BASE_URL = `http://localhost:${PORT}`;

// Get session cookie from command line or environment
const SESSION_COOKIE = process.env.SESSION_COOKIE || process.argv[2];

if (!SESSION_COOKIE) {
  console.error('❌ Session cookie required!');
  console.error('\nTo get your session cookie:');
  console.error('1. Sign in to the app at http://localhost:3001');
  console.error('2. Open browser DevTools (F12)');
  console.error('3. Go to Application/Storage > Cookies');
  console.error('4. Copy the session cookie value');
  console.error('\nUsage:');
  console.error('  SESSION_COOKIE="your-cookie" node scripts/test-api-endpoints.js');
  console.error('  OR');
  console.error('  node scripts/test-api-endpoints.js "your-cookie"');
  process.exit(1);
}

const headers = {
  'Cookie': SESSION_COOKIE,
  'Content-Type': 'application/json'
};

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      method,
      headers: data ? { ...headers, 'Content-Length': Buffer.byteLength(JSON.stringify(data)) } : headers
    };

    const req = http.request(`${BASE_URL}${path}`, options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        try {
          const json = responseData ? JSON.parse(responseData) : null;
          resolve({
            status: res.statusCode,
            ok: res.statusCode >= 200 && res.statusCode < 300,
            data: json,
            path
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            ok: res.statusCode >= 200 && res.statusCode < 300,
            data: responseData,
            path
          });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error(`Request timeout for ${path}`));
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

const endpoints = [
  // Core endpoints
  { method: 'GET', path: '/api/trucks', name: 'List Trucks' },
  { method: 'GET', path: '/api/telemetry/1', name: 'Get Telemetry' },
  { method: 'GET', path: '/api/teams', name: 'List Teams' },
  { method: 'GET', path: '/api/fuel', name: 'Get Fuel Data' },
  { method: 'GET', path: '/api/weather?lat=40.7128&lng=-74.0060', name: 'Get Weather' },
  { method: 'POST', path: '/api/weight-calculator', name: 'Weight Calculator', data: { weight: 10000, axles: 3 } },
  
  // AI endpoints
  { method: 'GET', path: '/api/ai/predictions', name: 'List Predictions' },
  { method: 'GET', path: '/api/ai/feed', name: 'AI Feed' },
  { method: 'GET', path: '/api/ai/insights/summary', name: 'Insights Summary' },
  { method: 'GET', path: '/api/ai/insights/goals', name: 'Insights Goals' },
  { method: 'GET', path: '/api/ai/insights/export', name: 'Export Insights' },
  { method: 'GET', path: '/api/ai/network/corridors', name: 'Network Corridors' },
  { method: 'GET', path: '/api/ai/notifications', name: 'Get Notifications' },
  { method: 'GET', path: '/api/ai/notifications/preferences', name: 'Notification Preferences' },
  { method: 'GET', path: '/api/ai/settings', name: 'Get AI Settings' },
  { method: 'GET', path: '/api/ai/settings/network', name: 'Get Network Settings' },
  
  // Other endpoints
  { method: 'GET', path: '/api/onboarding', name: 'Get Onboarding' },
  { method: 'GET', path: '/api/demo-data', name: 'Get Demo Data' },
  { method: 'GET', path: '/api/manifest', name: 'Get Manifest' },
];

async function testEndpoints() {
  console.log('🧪 Testing API Endpoints...\n');
  console.log(`Server: ${BASE_URL}\n`);

  const results = {
    passed: [],
    failed: [],
    errors: []
  };

  for (const endpoint of endpoints) {
    try {
      process.stdout.write(`Testing ${endpoint.name} (${endpoint.method} ${endpoint.path})... `);
      
      const result = await makeRequest(endpoint.method, endpoint.path, endpoint.data);
      
      if (result.ok) {
        console.log(`✅ ${result.status}`);
        results.passed.push({
          name: endpoint.name,
          path: endpoint.path,
          status: result.status
        });
      } else if (result.status === 401) {
        console.log(`⚠️  ${result.status} (Auth required - may need different cookie)`);
        results.failed.push({
          name: endpoint.name,
          path: endpoint.path,
          status: result.status,
          reason: 'Authentication issue'
        });
      } else if (result.status === 404) {
        console.log(`⚠️  ${result.status} (Not found)`);
        results.failed.push({
          name: endpoint.name,
          path: endpoint.path,
          status: result.status,
          reason: 'Not found'
        });
      } else {
        console.log(`❌ ${result.status}`);
        results.failed.push({
          name: endpoint.name,
          path: endpoint.path,
          status: result.status,
          data: result.data
        });
      }
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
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

  if (results.failed.length > 0) {
    console.log('\n❌ Failed Endpoints:');
    results.failed.forEach(f => {
      console.log(`   - ${f.name} (${f.path}): ${f.status} ${f.reason || ''}`);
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
      console.log(`   - ${p.name} (${p.path})`);
    });
  }

  return results;
}

// Test server connection first
async function checkServer() {
  return new Promise((resolve, reject) => {
    const req = http.get(`${BASE_URL}/api/manifest`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(3000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function main() {
  console.log('🔍 Checking server connection...\n');
  
  const serverOnline = await checkServer();
  if (!serverOnline) {
    console.error('❌ Cannot connect to server!');
    console.error(`\nMake sure the dev server is running on port ${PORT}:`);
    console.error('   npm run dev');
    process.exit(1);
  }

  console.log('✅ Server is online\n');
  
  await testEndpoints();
}

main().catch(console.error);

