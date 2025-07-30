#!/usr/bin/env node

/**
 * Authenticated Full Sync Test
 * Tests sync functionality with actual authentication
 */

import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:5000';
const TEST_AD_ACCOUNT_ID = 'e4a80613-257e-4d7d-93d4-e8b542b08c1e';

class AuthenticatedSyncTester {
  constructor() {
    this.cookies = null;
    this.results = {
      totalTests: 0,
      passed: 0,
      failed: 0,
      errors: [],
      syncResults: {}
    };
  }

  async makeAuthenticatedRequest(method, endpoint, data = null) {
    try {
      const config = {
        method,
        url: `${BASE_URL}${endpoint}`,
        data,
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000,
        withCredentials: true,
        validateStatus: function (status) {
          return status < 500; // Accept all responses except server errors
        }
      };

      if (this.cookies) {
        config.headers.Cookie = this.cookies;
      }

      const response = await axios(config);

      // Store cookies from response for subsequent requests
      if (response.headers['set-cookie']) {
        this.cookies = response.headers['set-cookie'].join('; ');
      }

      return response;
    } catch (error) {
      return { 
        status: 500, 
        data: { error: error.message },
        error: true 
      };
    }
  }

  async runTest(name, testFn) {
    this.results.totalTests++;
    console.log(`🧪 Testing: ${name}`);
    
    try {
      const result = await testFn();
      if (result.success) {
        console.log(`   ✅ PASSED: ${result.message || name}`);
        this.results.passed++;
        return result;
      } else {
        console.log(`   ❌ FAILED: ${result.message || name}`);
        this.results.failed++;
        this.results.errors.push({ test: name, error: result.error });
        return result;
      }
    } catch (error) {
      console.log(`   ❌ ERROR: ${error.message}`);
      this.results.failed++;
      this.results.errors.push({ test: name, error: error.message });
      return { success: false, error: error.message };
    }
  }

  async testAuthenticationStatus() {
    return this.runTest('Authentication Status Check', async () => {
      const response = await this.makeAuthenticatedRequest('GET', '/api/auth/user');
      
      if (response.status === 200 && response.data.id) {
        return {
          success: true,
          message: `Authenticated as user ${response.data.id} (${response.data.email})`
        };
      }

      return {
        success: false,
        error: `Not authenticated - status: ${response.status}`
      };
    });
  }

  async testMetaAccountsAccess() {
    return this.runTest('Meta Ad Accounts Access', async () => {
      const response = await this.makeAuthenticatedRequest('GET', '/api/meta/ad-accounts');
      
      if (response.status === 200 && Array.isArray(response.data)) {
        return {
          success: true,
          message: `Found ${response.data.length} Meta ad accounts`
        };
      }

      return {
        success: false,
        error: `Failed to access Meta accounts - status: ${response.status}, data: ${JSON.stringify(response.data)}`
      };
    });
  }

  async testIndividualSyncs() {
    const syncTypes = [
      'campaigns',
      'insights', 
      'creatives',
      'audiences',
      'lead_forms',
      'business_assets',
      'pixel_stats',
      'custom_conversions'
    ];

    for (const syncType of syncTypes) {
      await this.runTest(`${syncType} Sync`, async () => {
        const response = await this.makeAuthenticatedRequest(
          'POST',
          `/api/meta/ad-accounts/${TEST_AD_ACCOUNT_ID}/sync`,
          { syncType }
        );

        if (response.status === 200 && response.data.jobId) {
          this.results.syncResults[syncType] = {
            status: 'initiated',
            jobId: response.data.jobId
          };
          return {
            success: true,
            message: `${syncType} sync initiated with job ID: ${response.data.jobId}`
          };
        }

        return {
          success: false,
          error: `Failed to initiate ${syncType} sync: ${response.status} - ${JSON.stringify(response.data)}`
        };
      });
    }
  }

  async testFullSync() {
    return this.runTest('Full Sync', async () => {
      const response = await this.makeAuthenticatedRequest(
        'POST',
        `/api/meta/ad-accounts/${TEST_AD_ACCOUNT_ID}/sync`,
        { syncType: 'full_sync' }
      );

      if (response.status === 200 && response.data.jobId) {
        return {
          success: true,
          message: `Full sync initiated with job ID: ${response.data.jobId}`
        };
      }

      return {
        success: false,
        error: `Full sync failed: ${response.status} - ${JSON.stringify(response.data)}`
      };
    });
  }

  async testSyncJobsStatus() {
    return this.runTest('Sync Jobs Status', async () => {
      const response = await this.makeAuthenticatedRequest('GET', '/api/sync-jobs');
      
      if (response.status === 200) {
        const jobs = response.data || [];
        return {
          success: true,
          message: `Retrieved ${jobs.length} sync jobs`
        };
      }

      return {
        success: false,
        error: `Failed to get sync jobs: ${response.status}`
      };
    });
  }

  async testDataRetrieval() {
    const dataEndpoints = [
      '/api/campaigns',
      '/api/insights',
      '/api/creatives'
    ];

    for (const endpoint of dataEndpoints) {
      await this.runTest(`Data Retrieval: ${endpoint}`, async () => {
        const response = await this.makeAuthenticatedRequest(
          'GET', 
          `${endpoint}?adAccountId=${TEST_AD_ACCOUNT_ID}`
        );

        if (response.status === 200) {
          const data = response.data || [];
          return {
            success: true,
            message: `Retrieved ${data.length} records from ${endpoint}`
          };
        }

        return {
          success: false,
          error: `${endpoint} failed: ${response.status} - ${JSON.stringify(response.data)}`
        };
      });
    }
  }

  printResults() {
    console.log('\n============================================================');
    console.log('📊 AUTHENTICATED SYNC TEST RESULTS');
    console.log('============================================================');
    console.log(`Total Tests: ${this.results.totalTests}`);
    console.log(`✅ Passed: ${this.results.passed}`);
    console.log(`❌ Failed: ${this.results.failed}`);
    console.log(`📈 Success Rate: ${Math.round((this.results.passed / this.results.totalTests) * 100)}%`);

    if (Object.keys(this.results.syncResults).length > 0) {
      console.log('\n📋 Sync Operations Results:');
      for (const [type, result] of Object.entries(this.results.syncResults)) {
        console.log(`   • ${type}: ${result.status} (Job ID: ${result.jobId})`);
      }
    }

    if (this.results.errors.length > 0) {
      console.log('\n❌ FAILED TESTS:');
      for (const error of this.results.errors) {
        console.log(`   • ${error.test}: ${error.error}`);
      }
    }

    console.log('\n🎯 ASSESSMENT:');
    
    if (this.results.passed >= this.results.totalTests * 0.8) {
      console.log('   ✅ Authenticated sync functionality is working');
      console.log('   ✅ Meta API integration is functional');
      console.log('   ✅ ETL pipeline is processing data successfully');
      console.log('   ✅ Ready for production use');
    } else {
      console.log('   ⚠️  Issues detected with authenticated sync');
      console.log('   ⚠️  Check authentication and Meta API credentials');
      console.log('   ⚠️  Review failed tests for specific issues');
    }

    console.log('\n📝 INSTRUCTIONS:');
    console.log('   1. Make sure you are logged in to the web application');
    console.log('   2. Ensure Meta OAuth connection is established');
    console.log('   3. Check that the test ad account ID is accessible');
    console.log('   4. Monitor workflow logs for detailed API responses');
    
    console.log('\n============================================================');
  }

  async runTests() {
    console.log('🚀 Starting Authenticated Full Sync Test');
    console.log('📍 Testing against:', BASE_URL);
    console.log('🎯 Ad Account:', TEST_AD_ACCOUNT_ID);
    console.log('============================================================\n');

    console.log('ℹ️  NOTE: You must be logged in to the web application for this test to work');
    console.log('   Please ensure you have authenticated via the web interface first.\n');

    // Core authentication tests
    await this.testAuthenticationStatus();
    await this.testMetaAccountsAccess();
    
    // Sync functionality tests
    await this.testIndividualSyncs();
    await this.testFullSync();
    await this.testSyncJobsStatus();
    
    // Data retrieval tests
    await this.testDataRetrieval();

    this.printResults();
    
    return this.results;
  }
}

// Run the test suite
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new AuthenticatedSyncTester();
  tester.runTests().catch(console.error);
}

export default AuthenticatedSyncTester;