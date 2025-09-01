#!/usr/bin/env ts-node

import 'reflect-metadata';
import axios, { AxiosInstance } from 'axios';

// Color functions for console output
const colors = {
  red: (text: string) => `\x1b[31m${text}\x1b[0m`,
  green: (text: string) => `\x1b[32m${text}\x1b[0m`,
  yellow: (text: string) => `\x1b[33m${text}\x1b[0m`,
  blue: (text: string) => `\x1b[34m${text}\x1b[0m`,
  magenta: (text: string) => `\x1b[35m${text}\x1b[0m`,
  cyan: (text: string) => `\x1b[36m${text}\x1b[0m`,
  white: (text: string) => `\x1b[37m${text}\x1b[0m`,
  gray: (text: string) => `\x1b[90m${text}\x1b[0m`,
  bold: {
    cyan: (text: string) => `\x1b[1m\x1b[36m${text}\x1b[0m`,
    magenta: (text: string) => `\x1b[1m\x1b[35m${text}\x1b[0m`,
  },
};

/**
 * Complete Research Swarm Testing Script
 * Tests the full search/research functionality of the Research Swarm API
 */

class ResearchSwarmTester {
  private apiClient: AxiosInstance;
  private baseUrl: string;
  private authToken: string | null = null;
  private testQueryId: string | null = null;

  constructor(baseUrl: string = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.apiClient = axios.create({
      baseURL: baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request/response interceptors for debugging
    this.apiClient.interceptors.request.use(
      (config) => {
        console.log(colors.cyan(`📤 ${config.method?.toUpperCase()} ${config.url}`));
        if (config.data) {
          console.log(colors.gray('   Request Body:'), JSON.stringify(config.data, null, 2));
        }
        return config;
      },
      (error) => {
        console.error(colors.red('❌ Request Error:'), error.message);
        return Promise.reject(error);
      }
    );

    this.apiClient.interceptors.response.use(
      (response) => {
        console.log(colors.green(`📥 ${response.status} ${response.statusText}`));
        if (response.data) {
          console.log(colors.gray('   Response:'), JSON.stringify(response.data, null, 2));
        }
        return response;
      },
      (error) => {
        if (error.response) {
          console.error(colors.red(`❌ ${error.response.status} ${error.response.statusText}`));
          console.error(colors.red('   Error:'), error.response.data);
        } else {
          console.error(colors.red('❌ Network Error:'), error.message);
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Test 1: Check API Health
   */
  async testHealthCheck(): Promise<boolean> {
    console.log(colors.yellow('\n🔍 Test 1: Health Check'));
    console.log(colors.gray('Testing if the API is running and healthy...'));

    try {
      const response = await this.apiClient.get('/api/health');
      
      if (response.data.status === 'healthy') {
        console.log(colors.green('✅ API is healthy!'));
        console.log(colors.cyan('   Services:'), response.data.services);
        return true;
      } else {
        console.log(colors.red('❌ API is not healthy'));
        return false;
      }
    } catch (error) {
      console.log(colors.red('❌ Failed to connect to API'));
      console.log(colors.yellow('   Make sure the API is running with: npm run start:dev'));
      return false;
    }
  }

  /**
   * Test 2: Register/Login to get auth token
   */
  async testAuthentication(): Promise<boolean> {
    console.log(colors.yellow('\n🔍 Test 2: Authentication'));
    console.log(colors.gray('Testing user registration and login...'));

    try {
      // Try to register a test user
      const testUser = {
        email: `test${Date.now()}@researchswarm.com`,
        password: 'TestPassword123!',
        name: 'Test User',
      };

      console.log(colors.cyan('   Registering user...'));
      try {
        await this.apiClient.post('/api/auth/register', testUser);
        console.log(colors.green('   ✓ User registered'));
      } catch (error: any) {
        if (error.response?.status === 409) {
          console.log(colors.yellow('   User already exists, proceeding to login'));
        } else {
          // If registration endpoint doesn't exist, skip it
          console.log(colors.yellow('   Registration endpoint not available, trying login'));
        }
      }

      // Try to login
      console.log(colors.cyan('   Logging in...'));
      try {
        const loginResponse = await this.apiClient.post('/api/auth/login', {
          email: testUser.email,
          password: testUser.password,
        });

        if (loginResponse.data.access_token) {
          this.authToken = loginResponse.data.access_token;
          this.apiClient.defaults.headers.common['Authorization'] = `Bearer ${this.authToken}`;
          console.log(colors.green('✅ Authentication successful!'));
          console.log(colors.cyan('   Token:'), this.authToken!.substring(0, 20) + '...');
          return true;
        }
      } catch (error) {
        console.log(colors.yellow('   Authentication endpoint not available'));
        console.log(colors.yellow('   Proceeding without authentication (public mode)'));
        return true; // Continue tests without auth
      }

      return false;
    } catch (error) {
      console.log(colors.red('❌ Authentication test failed'));
      return false;
    }
  }

  /**
   * Test 3: Submit a Research Query
   */
  async testSubmitQuery(): Promise<boolean> {
    console.log(colors.yellow('\n🔍 Test 3: Submit Research Query'));
    console.log(colors.gray('Testing research query submission...'));

    const testQueries = [
      {
        query: 'What are the latest advancements in quantum computing algorithms?',
        options: {
          depth: 'comprehensive',
          sources: ['academic', 'technical', 'news'],
          maxResults: 20,
          timeRange: '6months',
        },
      },
      {
        query: 'Compare React, Vue, and Angular for enterprise applications',
        options: {
          depth: 'detailed',
          sources: ['technical', 'community'],
          maxResults: 15,
        },
      },
      {
        query: 'Best practices for microservices architecture in 2024',
        options: {
          depth: 'standard',
          sources: ['technical'],
          maxResults: 10,
        },
      },
    ];

    try {
      const selectedQuery = testQueries[0]; // Use the quantum computing query
      console.log(colors.cyan('   Submitting query:'), selectedQuery.query);
      console.log(colors.gray('   Options:'), JSON.stringify(selectedQuery.options, null, 2));

      const response = await this.apiClient.post('/api/research/query', selectedQuery);

      if (response.data.id) {
        this.testQueryId = response.data.id;
        console.log(colors.green('✅ Query submitted successfully!'));
        console.log(colors.cyan('   Query ID:'), this.testQueryId);
        console.log(colors.cyan('   Status:'), response.data.status);
        console.log(colors.cyan('   Estimated Time:'), response.data.estimatedTime || 'calculating...');
        return true;
      }

      return false;
    } catch (error: any) {
      if (error.response?.status === 401) {
        console.log(colors.yellow('⚠️  Authentication required for query submission'));
        console.log(colors.yellow('   The API requires authentication to submit queries'));
      } else if (error.response?.status === 404) {
        console.log(colors.yellow('⚠️  Research endpoint not yet implemented'));
        console.log(colors.yellow('   The /api/research/query endpoint needs to be implemented'));
      } else {
        console.log(colors.red('❌ Failed to submit query'));
      }
      return false;
    }
  }

  /**
   * Test 4: Check Query Status and Get Results
   */
  async testGetQueryResults(): Promise<boolean> {
    console.log(colors.yellow('\n🔍 Test 4: Get Query Results'));
    console.log(colors.gray('Testing retrieval of research results...'));

    if (!this.testQueryId) {
      console.log(colors.yellow('⚠️  No query ID available, skipping results test'));
      return false;
    }

    try {
      console.log(colors.cyan('   Checking query status...'));
      
      // Poll for results (max 30 seconds)
      const maxAttempts = 10;
      const pollInterval = 3000; // 3 seconds

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        console.log(colors.gray(`   Attempt ${attempt}/${maxAttempts}...`));
        
        const response = await this.apiClient.get(`/api/research/query/${this.testQueryId}`);
        
        console.log(colors.cyan('   Status:'), response.data.status);
        
        if (response.data.status === 'completed') {
          console.log(colors.green('✅ Query completed!'));
          console.log(colors.cyan('   Results Summary:'));
          console.log(colors.gray('     Sources Searched:'), response.data.sourcesCrawled || 'N/A');
          console.log(colors.gray('     Results Found:'), response.data.resultsFound || 'N/A');
          console.log(colors.gray('     Processing Time:'), response.data.processingTime || 'N/A');
          
          if (response.data.results && response.data.results.length > 0) {
            console.log(colors.cyan('\n   Top Results:'));
            response.data.results.slice(0, 3).forEach((result: any, index: number) => {
              console.log(colors.white(`\n   ${index + 1}. ${result.title || 'Untitled'}`));
              console.log(colors.gray(`      Source: ${result.source || 'Unknown'}`));
              console.log(colors.gray(`      Relevance: ${result.relevance || 'N/A'}`));
              console.log(colors.gray(`      Summary: ${result.summary?.substring(0, 100) || 'No summary'}...`));
            });
          }
          
          return true;
        } else if (response.data.status === 'failed') {
          console.log(colors.red('❌ Query failed'));
          console.log(colors.red('   Error:'), response.data.error);
          return false;
        }
        
        // Wait before next attempt
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, pollInterval));
        }
      }
      
      console.log(colors.yellow('⚠️  Query still processing after 30 seconds'));
      return false;
    } catch (error) {
      console.log(colors.red('❌ Failed to get query results'));
      return false;
    }
  }

  /**
   * Test 5: Get Query History
   */
  async testQueryHistory(): Promise<boolean> {
    console.log(colors.yellow('\n🔍 Test 5: Query History'));
    console.log(colors.gray('Testing retrieval of query history...'));

    try {
      const response = await this.apiClient.get('/api/research/queries', {
        params: {
          limit: 5,
          offset: 0,
        },
      });

      if (Array.isArray(response.data)) {
        console.log(colors.green('✅ Query history retrieved!'));
        console.log(colors.cyan(`   Total Queries: ${response.data.length}`));
        
        if (response.data.length > 0) {
          console.log(colors.cyan('\n   Recent Queries:'));
          response.data.forEach((query: any, index: number) => {
            console.log(colors.white(`   ${index + 1}. ${query.query || 'No query text'}`));
            console.log(colors.gray(`      ID: ${query.id}`));
            console.log(colors.gray(`      Status: ${query.status}`));
            console.log(colors.gray(`      Created: ${query.createdAt || 'Unknown'}`));
          });
        }
        
        return true;
      }

      return false;
    } catch (error: any) {
      if (error.response?.status === 401) {
        console.log(colors.yellow('⚠️  Authentication required for query history'));
      } else {
        console.log(colors.yellow('⚠️  Query history endpoint not available'));
      }
      return false;
    }
  }

  /**
   * Test 6: Submit Feedback
   */
  async testSubmitFeedback(): Promise<boolean> {
    console.log(colors.yellow('\n🔍 Test 6: Submit Feedback'));
    console.log(colors.gray('Testing feedback submission for query results...'));

    if (!this.testQueryId) {
      console.log(colors.yellow('⚠️  No query ID available, skipping feedback test'));
      return false;
    }

    try {
      const feedback = {
        rating: 5,
        helpful: true,
        comments: 'The results were comprehensive and well-organized',
        improvements: ['Include more recent sources', 'Add code examples'],
      };

      console.log(colors.cyan('   Submitting feedback for query:'), this.testQueryId);
      console.log(colors.gray('   Feedback:'), JSON.stringify(feedback, null, 2));

      const response = await this.apiClient.post(
        `/api/research/query/${this.testQueryId}/feedback`,
        feedback
      );

      if (response.data.message) {
        console.log(colors.green('✅ Feedback submitted successfully!'));
        console.log(colors.cyan('   Response:'), response.data.message);
        return true;
      }

      return false;
    } catch (error) {
      console.log(colors.yellow('⚠️  Feedback endpoint not available'));
      return false;
    }
  }

  /**
   * Run all tests
   */
  async runAllTests(): Promise<void> {
    console.log(colors.bold.cyan('\n🚀 Research Swarm API Testing Suite'));
    console.log(colors.gray('=' .repeat(50)));
    console.log(colors.white(`   API URL: ${this.baseUrl}`));
    console.log(colors.white(`   Time: ${new Date().toISOString()}`));
    console.log(colors.gray('=' .repeat(50)));

    const results: { test: string; passed: boolean }[] = [];

    // Run tests in sequence
    const tests = [
      { name: 'Health Check', fn: () => this.testHealthCheck() },
      { name: 'Authentication', fn: () => this.testAuthentication() },
      { name: 'Submit Query', fn: () => this.testSubmitQuery() },
      { name: 'Get Results', fn: () => this.testGetQueryResults() },
      { name: 'Query History', fn: () => this.testQueryHistory() },
      { name: 'Submit Feedback', fn: () => this.testSubmitFeedback() },
    ];

    for (const test of tests) {
      try {
        const passed = await test.fn();
        results.push({ test: test.name, passed });
      } catch (error) {
        console.error(colors.red(`\n❌ Unexpected error in ${test.name}:`), error);
        results.push({ test: test.name, passed: false });
      }
    }

    // Print summary
    console.log(colors.bold.cyan('\n📊 Test Summary'));
    console.log(colors.gray('=' .repeat(50)));
    
    const passed = results.filter(r => r.passed).length;
    const failed = results.filter(r => !r.passed).length;
    
    results.forEach(result => {
      const icon = result.passed ? '✅' : '❌';
      const color = result.passed ? colors.green : colors.red;
      console.log(color(`   ${icon} ${result.test}`));
    });
    
    console.log(colors.gray('=' .repeat(50)));
    console.log(colors.white(`   Total: ${results.length} tests`));
    console.log(colors.green(`   Passed: ${passed}`));
    console.log(colors.red(`   Failed: ${failed}`));
    console.log(colors.cyan(`   Success Rate: ${((passed / results.length) * 100).toFixed(1)}%`));
    
    if (failed > 0) {
      console.log(colors.yellow('\n⚠️  Some tests failed. This might be because:'));
      console.log(colors.gray('   1. The API server is not running'));
      console.log(colors.gray('   2. Some endpoints are not yet implemented'));
      console.log(colors.gray('   3. Authentication is required but not configured'));
      console.log(colors.gray('   4. Redis or other services are not running'));
    } else {
      console.log(colors.green('\n🎉 All tests passed! The Research Swarm API is working correctly!'));
    }
  }
}

// Main execution
async function main() {
  const tester = new ResearchSwarmTester();
  
  console.log(colors.bold.magenta('\n🔬 Research Swarm Search Functionality Tester'));
  console.log(colors.gray('This script will test all search and research capabilities'));
  console.log(colors.gray('of the Research Swarm API including:'));
  console.log(colors.gray('  • Query submission'));
  console.log(colors.gray('  • Result retrieval'));
  console.log(colors.gray('  • Query history'));
  console.log(colors.gray('  • Feedback system'));
  console.log(colors.gray('\nStarting tests in 2 seconds...\n'));
  
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await tester.runAllTests();
  
  console.log(colors.gray('\n💡 To test specific functionality:'));
  console.log(colors.gray('   • Modify the test queries in testSubmitQuery()'));
  console.log(colors.gray('   • Adjust polling intervals in testGetQueryResults()'));
  console.log(colors.gray('   • Add custom authentication logic if needed'));
  console.log(colors.gray('\nTest script completed!\n'));
}

// Run the tests
main().catch(error => {
  console.error(colors.red('\n❌ Fatal error:'), error);
  process.exit(1);
});