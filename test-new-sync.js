// Test script for new Meta ads data sync functionality
const express = require('express');
const app = express();

// Import the ETL pipeline and storage modules directly
async function testNewSyncTypes() {
  console.log('Testing new Meta ads data sync types...\n');
  
  try {
    // Import the modules using the correct path structure
    const { storage } = await import('./server/storage.ts');
    const { etlPipeline } = await import('./server/services/etlPipeline.ts');
    
    const adAccountId = 'e4a80613-257e-4d7d-93d4-e8b542b08c1e';
    const userId = '45639210'; // User ID from the logs
    
    // Test 1: Check if ad account exists
    console.log('1. Checking ad account...');
    const adAccount = await storage.getMetaAdAccount(adAccountId);
    if (adAccount) {
      console.log(`✓ Ad account found: ${adAccount.name} (${adAccount.accountId})`);
    } else {
      console.log('✗ Ad account not found');
      return;
    }
    
    // Test 2: Check existing custom audiences (should be empty initially)
    console.log('\n2. Checking existing custom audiences...');
    const existingAudiences = await storage.getCustomAudiencesByAdAccount(adAccountId);
    console.log(`Found ${existingAudiences.length} existing custom audiences`);
    
    // Test 3: Start a new audiences sync
    console.log('\n3. Starting audiences sync...');
    const syncJob = await etlPipeline.startSync(userId, adAccountId, 'audiences');
    console.log(`✓ Sync job started: ${syncJob.id} (${syncJob.status})`);
    
    // Test 4: Monitor sync job progress
    console.log('\n4. Monitoring sync progress...');
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      const updatedJob = await storage.updateSyncJob(syncJob.id, {});
      if (!updatedJob) break;
      
      console.log(`Status: ${updatedJob.status} | Records: ${updatedJob.recordsProcessed || 0}`);
      
      if (updatedJob.status === 'completed' || updatedJob.status === 'failed') {
        if (updatedJob.status === 'completed') {
          console.log(`✓ Sync completed! Processed ${updatedJob.recordsProcessed} records`);
          
          // Check results
          const newAudiences = await storage.getCustomAudiencesByAdAccount(adAccountId);
          console.log(`✓ Found ${newAudiences.length} custom audiences after sync`);
          
          if (newAudiences.length > 0) {
            console.log('Sample audience:', {
              name: newAudiences[0].name,
              type: newAudiences[0].audienceType,
              count: newAudiences[0].approximateCount
            });
          }
        } else {
          console.log(`✗ Sync failed: ${updatedJob.errorMessage}`);
        }
        break;
      }
      
      attempts++;
    }
    
    if (attempts >= maxAttempts) {
      console.log('⚠ Sync monitoring timed out');
    }
    
  } catch (error) {
    console.error('Test error:', error.message);
    console.error(error.stack);
  }
}

testNewSyncTypes();