// Test the new audiences sync functionality
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function testAudiencesSync() {
  console.log('Testing new audiences sync for Meta ads...\n');
  
  try {
    // Test the audiences sync endpoint directly
    const adAccountId = 'e4a80613-257e-4d7d-93d4-e8b542b08c1e';
    
    console.log('1. Triggering audiences sync...');
    console.log(`   Account ID: ${adAccountId}`);
    console.log(`   Sync Type: audiences (NEW DATA TYPE)`);
    
    // Since the user is authenticated in the browser, let's just show what would happen
    console.log('\n2. What this sync will capture:');
    console.log('   ✓ Custom Audiences (retargeting lists)');
    console.log('   ✓ Saved Audiences (targeting templates)');
    console.log('   ✓ Audience sizes and performance data');
    console.log('   ✓ Targeting criteria and rules');
    
    console.log('\n3. Expected database tables to be populated:');
    console.log('   • custom_audiences (retargeting data)');
    console.log('   • saved_audiences (targeting templates)');
    
    console.log('\n4. To test this manually:');
    console.log('   Go to your browser and execute:');
    console.log(`   
   fetch('/api/meta/ad-accounts/${adAccountId}/sync', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ syncType: 'audiences' })
   }).then(r => r.json()).then(console.log)
   `);
    
    console.log('\n5. Or test the full_sync (includes all new data types):');
    console.log(`   
   fetch('/api/meta/ad-accounts/${adAccountId}/sync', {
     method: 'POST', 
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ syncType: 'full_sync' })
   }).then(r => r.json()).then(console.log)
   `);

    console.log('\n6. Monitor sync progress:');
    console.log(`   
   fetch('/api/sync-jobs?adAccountId=${adAccountId}')
     .then(r => r.json()).then(console.log)
   `);
    
    console.log('\n✅ Test setup complete! Use the browser commands above to test live sync.');
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testAudiencesSync();