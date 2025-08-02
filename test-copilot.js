#!/usr/bin/env node

/**
 * Test Copilot API
 * Tests the AI Copilot functionality
 */

import axios from 'axios';

const BASE_URL = 'http://localhost:5000';
const TEST_AD_ACCOUNT_ID = 'f6c2a362-e341-4291-9f2c-b64fd90de8f3';

async function testCopilot() {
  console.log('Testing AI Copilot functionality...\n');

  try {
    // First, let's test asking a question
    console.log('1. Testing copilot query...');
    const askResponse = await axios.post(`${BASE_URL}/api/copilot/ask`, {
      query: "What are my top performing campaigns this week?",
      adAccountId: TEST_AD_ACCOUNT_ID
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      // Skip auth for testing
      validateStatus: () => true
    });

    console.log('Response:', JSON.stringify(askResponse.data, null, 2));

    if (askResponse.data.type === 'clarification_needed') {
      console.log('\n✓ Copilot is working! It asked clarifying questions:');
      askResponse.data.questions.forEach((q, i) => {
        console.log(`  ${i + 1}. ${q.question}`);
        if (q.options) {
          q.options.forEach(opt => {
            console.log(`     - ${opt.label}: ${opt.description || ''}`);
          });
        }
      });
    } else if (askResponse.data.insights) {
      console.log('\n✓ Copilot provided direct insights:');
      console.log(askResponse.data.insights);
    }

    // Test getting suggestions
    console.log('\n2. Testing copilot suggestions...');
    const suggestionsResponse = await axios.get(
      `${BASE_URL}/api/copilot/suggestions?adAccountId=${TEST_AD_ACCOUNT_ID}`,
      {
        validateStatus: () => true
      }
    );

    if (suggestionsResponse.data.suggestions) {
      console.log('\n✓ Copilot suggestions working! Suggested questions:');
      suggestionsResponse.data.suggestions.forEach((s, i) => {
        console.log(`  ${i + 1}. ${s}`);
      });
    }

  } catch (error) {
    console.error('Error testing copilot:', error.message);
  }
}

testCopilot();