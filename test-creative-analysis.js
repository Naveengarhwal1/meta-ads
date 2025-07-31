const axios = require('axios');
const fs = require('fs');

// Test configuration
const API_BASE_URL = 'http://localhost:5000';
const TEST_VIDEO_CREATIVE = {
  id: 'test_video_creative_123',
  name: 'Test Video Ad Campaign',
  video_url: 'https://videos.pexels.com/video-files/3163534/3163534-uhd_2560_1440_30fps.mp4', // Sample video URL
  title: 'Product Launch Video',
  body: 'Introducing our new product line',
  call_to_action_type: 'LEARN_MORE',
  link_url: 'https://example.com',
  created_time: new Date().toISOString(),
  updated_time: new Date().toISOString()
};

const TEST_IMAGE_CREATIVE = {
  id: 'test_image_creative_456',
  name: 'Test Image Ad Campaign',
  image_url: 'https://images.pexels.com/photos/270348/pexels-photo-270348.jpeg', // Sample image URL
  title: 'Product Image Ad',
  body: 'Check out our amazing product',
  call_to_action_type: 'SHOP_NOW',
  link_url: 'https://example.com',
  created_time: new Date().toISOString(),
  updated_time: new Date().toISOString()
};

async function getCookie() {
  try {
    const authResponse = await axios.get(`${API_BASE_URL}/api/auth/user`, {
      withCredentials: true,
      headers: {
        Cookie: fs.readFileSync('.test-cookie', 'utf8').trim()
      }
    });
    return fs.readFileSync('.test-cookie', 'utf8').trim();
  } catch (error) {
    console.error('Authentication required. Please login first.');
    process.exit(1);
  }
}

async function getAdAccountId(cookie) {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/meta/ad-accounts`, {
      headers: { Cookie: cookie }
    });
    
    if (response.data && response.data.length > 0) {
      return response.data[0].id;
    }
    throw new Error('No ad accounts found');
  } catch (error) {
    console.error('Failed to get ad account:', error.message);
    throw error;
  }
}

async function simulateCreativeSync(cookie, adAccountId, creative) {
  console.log(`\n📝 Simulating sync for ${creative.video_url ? 'VIDEO' : 'IMAGE'} creative: ${creative.id}`);
  
  try {
    // First, insert the creative into the database
    const response = await axios.post(`${API_BASE_URL}/api/test/creative`, {
      adAccountId,
      creative
    }, {
      headers: { Cookie: cookie }
    });
    
    console.log(`✅ Creative inserted: ${creative.name}`);
    return response.data;
  } catch (error) {
    console.error(`❌ Failed to insert creative:`, error.response?.data || error.message);
    throw error;
  }
}

async function waitForAnalysis(creativeId, maxAttempts = 10) {
  console.log(`\n⏳ Waiting for Gemini analysis to complete...`);
  
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds between checks
    
    try {
      const insights = await getCreativeInsights(creativeId);
      if (insights && insights.length > 0) {
        return insights[0];
      }
    } catch (error) {
      // Continue waiting
    }
    
    console.log(`   Attempt ${i + 1}/${maxAttempts}...`);
  }
  
  return null;
}

async function getCreativeInsights(creativeId) {
  const cookie = await getCookie();
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/ai-insights`, {
      headers: { Cookie: cookie }
    });
    
    const insights = response.data.filter(insight => 
      insight.metadata?.creativeId === creativeId &&
      insight.type === 'creative_analysis'
    );
    
    return insights;
  } catch (error) {
    console.error('Failed to get insights:', error.message);
    return [];
  }
}

async function validateVideoAnalysis(analysis) {
  console.log('\n🔍 Validating VIDEO analysis structure...');
  
  const requiredFields = [
    'ad_type',
    'target_user_and_use_case',
    'core_product_functionality',
    'emotional_and_messaging_appeal',
    'visual_and_audio_style'
  ];
  
  const errors = [];
  
  if (analysis.ad_type !== 'video') {
    errors.push(`Expected ad_type to be 'video', got '${analysis.ad_type}'`);
  }
  
  requiredFields.forEach(field => {
    if (!analysis[field]) {
      errors.push(`Missing required field: ${field}`);
    } else if (field !== 'ad_type') {
      // Check sub-fields
      if (!analysis[field].tag) {
        errors.push(`Missing tag in ${field}`);
      }
      if (!analysis[field].explanation) {
        errors.push(`Missing explanation in ${field}`);
      }
    }
  });
  
  return errors;
}

async function validateImageAnalysis(analysis) {
  console.log('\n🔍 Validating IMAGE analysis structure...');
  
  const requiredFields = [
    'ad_type',
    'visual_theme_and_mood',
    'core_message_or_benefit_highlighted',
    'key_visual_elements',
    'content_structure'
  ];
  
  const errors = [];
  
  if (analysis.ad_type !== 'static') {
    errors.push(`Expected ad_type to be 'static', got '${analysis.ad_type}'`);
  }
  
  requiredFields.forEach(field => {
    if (!analysis[field]) {
      errors.push(`Missing required field: ${field}`);
    } else if (field !== 'ad_type') {
      // Check sub-fields
      if (!analysis[field].tag) {
        errors.push(`Missing tag in ${field}`);
      }
      if (!analysis[field].explanation) {
        errors.push(`Missing explanation in ${field}`);
      }
    }
  });
  
  return errors;
}

async function addTestEndpoint() {
  // Create a temporary test endpoint for inserting creatives
  const testEndpointCode = `
  // Test endpoint for creative insertion
  app.post('/api/test/creative', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId, creative } = req.body;
      
      // Insert the creative
      await storage.upsertCreative({
        id: creative.id,
        adAccountId,
        name: creative.name,
        title: creative.title,
        body: creative.body,
        imageUrl: creative.image_url,
        videoUrl: creative.video_url,
        callToActionType: creative.call_to_action_type,
        linkUrl: creative.link_url,
        createdTime: new Date(creative.created_time),
        updatedTime: new Date(creative.updated_time)
      });
      
      // Trigger automatic analysis if Gemini is configured
      if (process.env.GEMINI_API_KEY) {
        const etlPipeline = new ETLPipeline();
        const assetUrl = creative.video_url || creative.image_url;
        const isVideo = !!creative.video_url;
        
        // Get ad account for context
        const adAccount = await storage.getMetaAdAccount(adAccountId);
        const context = {
          adAccountName: adAccount?.accountName || 'Test Account'
        };
        
        // Call the private method using reflection
        await (etlPipeline as any).analyzeCreativeAutomatically(
          creative.id,
          assetUrl,
          adAccountId,
          context,
          isVideo
        );
      }
      
      res.json({ success: true, creativeId: creative.id });
    } catch (error) {
      console.error('Test creative insertion error:', error);
      res.status(500).json({ error: error.message });
    }
  });`;
  
  return testEndpointCode;
}

async function runTest() {
  console.log('🧪 Starting Automatic Creative Analysis Test\n');
  console.log('Prerequisites:');
  console.log('- GEMINI_API_KEY must be configured');
  console.log('- User must be logged in');
  console.log('- At least one Meta ad account must be connected\n');
  
  try {
    // Get authentication cookie
    const cookie = await getCookie();
    console.log('✅ Authentication successful');
    
    // Get ad account ID
    const adAccountId = await getAdAccountId(cookie);
    console.log(`✅ Using ad account: ${adAccountId}`);
    
    // Check if GEMINI_API_KEY is configured
    const healthResponse = await axios.get(`${API_BASE_URL}/api/health`);
    console.log('✅ Server is healthy');
    
    console.log('\n' + '='.repeat(50));
    console.log('TEST 1: VIDEO CREATIVE ANALYSIS');
    console.log('='.repeat(50));
    
    // Test video creative
    try {
      await simulateCreativeSync(cookie, adAccountId, TEST_VIDEO_CREATIVE);
      
      // Wait for analysis to complete
      const videoInsight = await waitForAnalysis(TEST_VIDEO_CREATIVE.id);
      
      if (videoInsight) {
        console.log('\n✅ Video analysis completed!');
        const analysis = videoInsight.metadata.analysis;
        
        console.log('\n📊 Analysis Results:');
        console.log(JSON.stringify(analysis, null, 2));
        
        // Validate structure
        const errors = await validateVideoAnalysis(analysis);
        
        if (errors.length === 0) {
          console.log('\n✅ Video analysis structure is valid!');
        } else {
          console.log('\n❌ Video analysis validation errors:');
          errors.forEach(error => console.log(`   - ${error}`));
        }
      } else {
        console.log('\n❌ Video analysis timed out or failed');
      }
    } catch (error) {
      console.error('\n❌ Video test failed:', error.message);
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('TEST 2: IMAGE CREATIVE ANALYSIS');
    console.log('='.repeat(50));
    
    // Test image creative
    try {
      await simulateCreativeSync(cookie, adAccountId, TEST_IMAGE_CREATIVE);
      
      // Wait for analysis to complete
      const imageInsight = await waitForAnalysis(TEST_IMAGE_CREATIVE.id);
      
      if (imageInsight) {
        console.log('\n✅ Image analysis completed!');
        const analysis = imageInsight.metadata.analysis;
        
        console.log('\n📊 Analysis Results:');
        console.log(JSON.stringify(analysis, null, 2));
        
        // Validate structure
        const errors = await validateImageAnalysis(analysis);
        
        if (errors.length === 0) {
          console.log('\n✅ Image analysis structure is valid!');
        } else {
          console.log('\n❌ Image analysis validation errors:');
          errors.forEach(error => console.log(`   - ${error}`));
        }
      } else {
        console.log('\n❌ Image analysis timed out or failed');
      }
    } catch (error) {
      console.error('\n❌ Image test failed:', error.message);
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('📋 TEST SUMMARY');
    console.log('='.repeat(50));
    console.log('\nThe test validates that:');
    console.log('1. Video creatives are properly identified and analyzed');
    console.log('2. Image creatives are properly identified and analyzed');
    console.log('3. Analysis results have the correct structure');
    console.log('4. Results are stored as AI insights');
    console.log('\n✅ Test completed!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Note about test endpoint
console.log(`
NOTE: This test requires a temporary endpoint to be added to server/routes.ts.
Add the following code to your routes file:

${addTestEndpoint()}

After adding the endpoint, restart the server and run this test.
`);

// Run the test
runTest();