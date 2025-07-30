#!/usr/bin/env node

/**
 * Comprehensive Meta APIs Test Suite
 * Tests all Meta Graph API integrations through our application endpoints
 */

import http from 'http';

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:5000',
  adAccountId: 'e4a80613-257e-4d7d-93d4-e8b542b08c1e',
  timeout: 30000
};

// API test cases - Using correct API endpoints from routes.ts
const API_TESTS = [
  {
    name: 'Ad Accounts List',
    endpoint: '/api/meta/ad-accounts',
    method: 'GET'
  },
  {
    name: 'Campaigns Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'campaigns' }
  },
  {
    name: 'Insights Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'insights' }
  },
  {
    name: 'Creatives Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'creatives' }
  },
  {
    name: 'Audiences Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'audiences' }
  },
  {
    name: 'Lead Forms Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'lead_forms' }
  },
  {
    name: 'Business Assets Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'business_assets' }
  },
  {
    name: 'Enhanced Insights Sync',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'enhanced_insights' }
  },
  {
    name: 'Full Sync Test',
    endpoint: `/api/meta/ad-accounts/${TEST_CONFIG.adAccountId}/sync`,
    method: 'POST',
    data: { syncType: 'full_sync' }
  },
  {
    name: 'Sync Jobs Status',
    endpoint: '/api/sync-jobs',
    method: 'GET'
  },
  {
    name: 'Campaigns Data',
    endpoint: `/api/campaigns?adAccountId=${TEST_CONFIG.adAccountId}`,
    method: 'GET'
  }
];

// HTTP request helper
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: body, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(TEST_CONFIG.timeout, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

// Test runner
async function runTest(test) {
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: test.endpoint,
    method: test.method,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  };

  if (test.data && test.method !== 'GET') {
    options.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(test.data));
  }

  try {
    console.log(`\n🧪 Testing: ${test.name}`);
    console.log(`   Method: ${test.method} ${test.endpoint}`);
    if (test.data) {
      console.log(`   Data: ${JSON.stringify(test.data)}`);
    }

    const result = await makeRequest(options, test.data);
    
    console.log(`   Status: ${result.status}`);
    
    if (result.status === 200 || result.status === 201) {
      console.log(`   ✅ SUCCESS`);
      if (result.data.message) {
        console.log(`   Message: ${result.data.message}`);
      }
      if (result.data.jobId) {
        console.log(`   Job ID: ${result.data.jobId}`);
      }
      if (result.data.length !== undefined) {
        console.log(`   Records: ${result.data.length} items`);
      }
      return { success: true, test: test.name, result };
    } else if (result.status === 401) {
      console.log(`   ⚠️  AUTHENTICATION REQUIRED`);
      console.log(`   Note: This endpoint requires user authentication`);
      return { success: false, test: test.name, result, authRequired: true };
    } else {
      console.log(`   ❌ FAILED`);
      console.log(`   Error: ${JSON.stringify(result.data)}`);
      return { success: false, test: test.name, result };
    }
  } catch (error) {
    console.log(`   💥 ERROR: ${error.message}`);
    return { success: false, test: test.name, error: error.message };
  }
}

// Main test execution
async function runAllTests() {
  console.log('🚀 Starting Meta APIs Comprehensive Test Suite');
  console.log(`📍 Testing against: ${TEST_CONFIG.baseUrl}`);
  console.log(`🎯 Ad Account: ${TEST_CONFIG.adAccountId}`);
  console.log('=' .repeat(60));

  const results = [];
  let successCount = 0;
  let failCount = 0;

  // Test server connectivity first
  try {
    console.log('\n🔍 Testing server connectivity...');
    const healthCheck = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/meta/ad-accounts',
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    
    if (healthCheck.status === 200) {
      console.log('   ✅ Server is running and responsive');
    } else {
      console.log(`   ⚠️  Server responded with status: ${healthCheck.status}`);
    }
  } catch (error) {
    console.log(`   ❌ Server connectivity failed: ${error.message}`);
    console.log('   Please ensure the application is running on localhost:5000');
    process.exit(1);
  }

  // Run all API tests
  for (const test of API_TESTS) {
    const result = await runTest(test);
    results.push(result);
    
    if (result.success) {
      successCount++;
    } else {
      failCount++;
    }

    // Small delay between tests to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Summary
  console.log('\n' + '=' .repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('=' .repeat(60));
  console.log(`Total Tests: ${results.length}`);
  console.log(`✅ Passed: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📈 Success Rate: ${Math.round((successCount / results.length) * 100)}%`);

  if (failCount > 0) {
    console.log('\n❌ FAILED TESTS:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`   • ${r.test}: ${r.error || 'API Error'}`);
    });
  }

  console.log('\n🎯 RECOMMENDATIONS:');
  if (successCount === results.length) {
    console.log('   ✅ All APIs are working correctly!');
    console.log('   ✅ Meta integration is production-ready');
  } else {
    console.log('   ⚠️  Some APIs failed - check authentication and permissions');
    console.log('   ⚠️  Verify Meta app credentials and ad account access');
  }

  process.exit(failCount > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('💥 Test suite failed:', error);
  process.exit(1);
});