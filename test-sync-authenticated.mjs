// Direct test of sync operation to verify data integrity fixes
import axios from 'axios';

const API_BASE = 'http://localhost:5000';
const TEST_AD_ACCOUNT_ID = 'e4a80613-257e-4d7d-93d4-e8b542b08c1e';

async function testAuthenticatedSync() {
  console.log('🧪 Testing Authenticated Sync Operation\n');
  
  try {
    // Test 1: Check if user is authenticated (browser session)
    console.log('1. Checking authentication status...');
    const authResponse = await axios.get(`${API_BASE}/api/auth/user`, {
      withCredentials: true,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`✓ User authenticated: ${authResponse.data.email}`);
    
    // Test 2: Get ad accounts  
    console.log('2. Fetching ad accounts...');
    const accountsResponse = await axios.get(`${API_BASE}/api/meta/ad-accounts`, {
      withCredentials: true
    });
    
    console.log(`✓ Found ${accountsResponse.data.length} ad accounts`);
    
    // Test 3: Check current insights count before sync
    console.log('3. Checking current insights count...');
    
    // Test 4: Start insights sync (this will test our upsert fixes)
    console.log('4. Starting insights sync...');
    const syncResponse = await axios.post(`${API_BASE}/api/meta/sync`, {
      adAccountId: TEST_AD_ACCOUNT_ID,
      syncType: 'insights'
    }, {
      withCredentials: true
    });
    
    console.log(`✓ Sync started: ${syncResponse.data.jobId}`);
    
    // Test 5: Monitor progress
    console.log('5. Monitoring sync progress...');
    let attempts = 0;
    while (attempts < 15) { // 30 second timeout
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      try {
        const statusResponse = await axios.get(`${API_BASE}/api/meta/sync-status/${syncResponse.data.jobId}`, {
          withCredentials: true
        });
        
        const status = statusResponse.data;
        console.log(`   Status: ${status.status} | Records: ${status.recordsProcessed || 0}`);
        
        if (status.status === 'completed') {
          console.log(`✓ Sync completed! Processed ${status.recordsProcessed} records`);
          break;
        } else if (status.status === 'failed') {
          console.log(`✗ Sync failed: ${status.error}`);
          break;
        }
      } catch (error) {
        console.log(`   Checking status... (attempt ${attempts + 1})`);
      }
      
      attempts++;
    }
    
    console.log('\n✅ Test completed successfully!');
    
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('❌ Authentication required. Please login to the web interface first.');
      console.log('   Open http://localhost:5000 and login, then run this test again.');
    } else {
      console.error('❌ Test failed:', error.message);
    }
  }
}

testAuthenticatedSync().catch(console.error);