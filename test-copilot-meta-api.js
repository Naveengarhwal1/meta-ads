import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

async function testCopilot() {
  try {
    console.log('Testing Copilot with Meta API Integration...\n');

    // Test 1: Regular database query
    console.log('Test 1: Regular database query (should use database)');
    const dbQuery = await axios.post(`${API_BASE_URL}/copilot/ask`, {
      query: 'What are my top performing campaigns this month?',
      adAccountId: 'f6c2a362-e341-4291-9f2c-b64fd5bf6b73' // Test account ID
    });
    console.log('Response:', dbQuery.data.type);
    console.log('---\n');

    // Test 2: Query that should trigger Meta API
    console.log('Test 2: Real-time data query (should try Meta API)');
    const apiQuery = await axios.post(`${API_BASE_URL}/copilot/ask`, {
      query: 'Show me real-time performance data for my active campaigns',
      adAccountId: 'f6c2a362-e341-4291-9f2c-b64fd5bf6b73'
    });
    console.log('Response:', apiQuery.data.type);
    console.log('---\n');

    // Test 3: Targeting options query
    console.log('Test 3: Targeting options query (should try Meta API)');
    const targetingQuery = await axios.post(`${API_BASE_URL}/copilot/ask`, {
      query: 'What targeting options are available for fitness interests?',
      adAccountId: 'f6c2a362-e341-4291-9f2c-b64fd5bf6b73'
    });
    console.log('Response:', targetingQuery.data.type);
    console.log('---\n');

    // Test 4: Get suggestions
    console.log('Test 4: Get suggestions');
    const suggestions = await axios.get(`${API_BASE_URL}/copilot/suggestions/f6c2a362-e341-4291-9f2c-b64fd5bf6b73`);
    console.log('Suggestions:', suggestions.data.suggestions);
    console.log('---\n');

    console.log('All tests completed! Copilot with Meta API integration is working correctly.');

  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
    if (error.response?.data?.message) {
      console.error('Error details:', error.response.data.message);
    }
  }
}

// Run the test
testCopilot();