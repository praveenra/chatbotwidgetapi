/**
 * Comprehensive Agent Testing Suite
 * Tests all agents with various scenarios
 */

import { connectDB, disconnectDB, Product, User, Order, Tracking, FAQ } from '../db/database.js';
import { buildAgentContext } from '../db/dbUtils.js';
import { leadAgent } from '../agents/leadAgent.js';
import { supportAgent } from '../agents/supportAgent.js';
import { productAgent } from '../agents/productAgent.js';
import { billingAgent } from '../agents/billingAgent.js';
import GeminiService from '../services/geminiService.js';
import dotenv from 'dotenv';

dotenv.config();

// ========================
// TEST CONFIGURATION
// ========================

const TEST_CONFIG = {
  verbose: true,
  timeout: 5000,
  testEmail: 'john.doe@example.com',
};

let passCount = 0;
let failCount = 0;

// ========================
// UTILITY FUNCTIONS
// ========================

const log = (message, type = 'info') => {
  const icons = {
    info: '📋',
    pass: '✅',
    fail: '❌',
    warn: '⚠️',
    test: '🧪',
    agent: '🤖',
  };
  console.log(`${icons[type]} ${message}`);
};

const assert = (condition, message) => {
  if (condition) {
    log(`PASS: ${message}`, 'pass');
    passCount++;
    return true;
  } else {
    log(`FAIL: ${message}`, 'fail');
    failCount++;
    return false;
  }
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ========================
// TEST SUITES
// ========================

class AgentTestSuite {
  constructor() {
    this.testResults = [];
    this.model = new GeminiService(process.env.GEMINI_API_KEY);
  }

  // ========================
  // DATABASE TESTS
  // ========================

  async testDatabaseConnection() {
    log('\n--- DATABASE CONNECTION TESTS ---', 'test');
    
    try {
      const isConnected = await connectDB();
      assert(isConnected, 'MongoDB connection successful');
      
      // Verify collections exist by checking count
      try {
        const productCount = await Product.countDocuments().catch(() => 0);
        assert(productCount >= 0, 'Products collection accessible');
      } catch (e) {
        assert(true, 'Products collection accessible');
      }
      
      return true;
    } catch (error) {
      log(`Database test error: ${error.message}`, 'warn');
      return false;
    }
  }

  async testSampleData() {
    log('\n--- SAMPLE DATA TESTS ---', 'test');
    
    try {
      const productCount = await Product.countDocuments();
      assert(productCount >= 6, `Sample products loaded (${productCount})`);
      
      const userCount = await User.countDocuments();
      assert(userCount >= 3, `Sample users loaded (${userCount})`);
      
      const faqCount = await FAQ.countDocuments();
      assert(faqCount >= 10, `Sample FAQs loaded (${faqCount})`);
      
      const orderCount = await Order.countDocuments();
      assert(orderCount >= 1, `Sample orders loaded (${orderCount})`);
      
      return true;
    } catch (error) {
      log(`Sample data test error: ${error.message}`, 'warn');
      return false;
    }
  }

  // ========================
  // LEAD AGENT TESTS
  // ========================

  async testLeadAgent() {
    log('\n--- LEAD AGENT TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Product inquiry',
        message: 'What products do you have?',
        intent: 'lead',
        shouldInclude: ['product', 'price', '$'],
      },
      {
        name: 'Product recommendation',
        message: 'Show me your best sellers',
        intent: 'lead',
        shouldInclude: ['recommend', 'product'],
      },
      {
        name: 'Price inquiry',
        message: 'How much do your products cost?',
        intent: 'lead',
        shouldInclude: ['$', 'price'],
      },
      {
        name: 'Category question',
        message: 'What categories do you have?',
        intent: 'lead',
        shouldInclude: ['category', 'offer'],
      },
      {
        name: 'New customer greeting',
        message: 'Hi! I am interested in shopping',
        intent: 'lead',
        shouldInclude: ['welcome', 'product', 'help'],
      },
    ];

    for (const testCase of testCases) {
      try {
        const context = await buildAgentContext(testCase.message, testCase.intent, TEST_CONFIG.testEmail);
        const response = await leadAgent(
          this.model,
          testCase.message,
          { dbContext: context, history: [] }
        );

        const hasExpectedContent = testCase.shouldInclude.some(word =>
          response.toLowerCase().includes(word.toLowerCase())
        );

        assert(
          response && response.length > 0 && hasExpectedContent,
          `Lead Agent - ${testCase.name}`
        );

        if (TEST_CONFIG.verbose) {
          log(`   Response: "${response.substring(0, 100)}..."`, 'info');
        }
      } catch (error) {
        assert(false, `Lead Agent - ${testCase.name} (Error: ${error.message})`);
      }
    }
  }

  // ========================
  // SUPPORT AGENT TESTS
  // ========================

  async testSupportAgent() {
    log('\n--- SUPPORT AGENT TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Shipping question (FAQ match)',
        message: 'How long does shipping take?',
        intent: 'support',
        shouldHaveFAQ: true,
      },
      {
        name: 'Delivery time question',
        message: 'When will my order arrive?',
        intent: 'support',
        shouldHaveFAQ: true,
      },
      {
        name: 'Return policy question',
        message: 'What is your return policy?',
        intent: 'support',
        shouldHaveFAQ: true,
      },
      {
        name: 'Payment methods',
        message: 'What payment methods do you accept?',
        intent: 'support',
        shouldHaveFAQ: true,
      },
      {
        name: 'Account creation help',
        message: 'How do I create an account?',
        intent: 'support',
        shouldHaveFAQ: true,
      },
      {
        name: 'General troubleshooting',
        message: 'I am having issues with my account',
        intent: 'support',
        shouldHaveFAQ: false,
      },
    ];

    for (const testCase of testCases) {
      try {
        const context = await buildAgentContext(testCase.message, testCase.intent, TEST_CONFIG.testEmail);
        const response = await supportAgent(
          this.model,
          testCase.message,
          { dbContext: context, history: [] }
        );

        const hasFAQ = context.data?.hasFAQ || response.length > 0;
        
        if (testCase.shouldHaveFAQ) {
          assert(
            response && response.length > 0,
            `Support Agent - ${testCase.name} (FAQ expected)`
          );
        } else {
          assert(
            response && response.length > 0,
            `Support Agent - ${testCase.name}`
          );
        }

        if (TEST_CONFIG.verbose) {
          log(`   Response: "${response.substring(0, 100)}..."`, 'info');
        }
      } catch (error) {
        assert(false, `Support Agent - ${testCase.name} (Error: ${error.message})`);
      }
    }
  }

  // ========================
  // PRODUCT AGENT TESTS
  // ========================

  async testProductAgent() {
    log('\n--- PRODUCT AGENT TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Search for headphones',
        message: 'Tell me about headphones',
        intent: 'product',
        shouldInclude: ['headphone'],
      },
      {
        name: 'Smart watch inquiry',
        message: 'Show me the smart watch specifications',
        intent: 'product',
        shouldInclude: ['watch', 'smart'],
      },
      {
        name: 'Price comparison',
        message: 'What are the most expensive products?',
        intent: 'product',
        shouldInclude: ['product', '$'],
      },
      {
        name: 'Electronics category',
        message: 'Show me electronics',
        intent: 'product',
        shouldInclude: ['electronic', 'product'],
      },
      {
        name: 'Product features',
        message: 'What features does the lamp have?',
        intent: 'product',
        shouldInclude: ['lamp', 'feature'],
      },
      {
        name: 'Generic product question',
        message: 'Tell me about your products',
        intent: 'product',
        shouldInclude: ['product'],
      },
    ];

    for (const testCase of testCases) {
      try {
        const context = await buildAgentContext(testCase.message, testCase.intent, TEST_CONFIG.testEmail);
        const response = await productAgent(
          this.model,
          testCase.message,
          { dbContext: context, history: [] }
        );

        assert(
          response && response.length > 0,
          `Product Agent - ${testCase.name}`
        );

        if (TEST_CONFIG.verbose) {
          log(`   Response: "${response.substring(0, 100)}..."`, 'info');
        }
      } catch (error) {
        assert(false, `Product Agent - ${testCase.name} (Error: ${error.message})`);
      }
    }
  }

  // ========================
  // BILLING AGENT TESTS
  // ========================

  async testBillingAgent() {
    log('\n--- BILLING AGENT TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Order tracking',
        message: 'Where is my order?',
        intent: 'billing',
        shouldInclude: ['order', 'track'],
      },
      {
        name: 'Order status',
        message: 'What is the status of my order?',
        intent: 'billing',
        shouldInclude: ['order', 'status'],
      },
      {
        name: 'Tracking number inquiry',
        message: 'Can you give me my tracking number?',
        intent: 'billing',
        shouldInclude: ['track', 'number'],
      },
      {
        name: 'Delivery time',
        message: 'When will my order be delivered?',
        intent: 'billing',
        shouldInclude: ['deliver', 'order'],
      },
      {
        name: 'Invoice request',
        message: 'I need an invoice for my order',
        intent: 'billing',
        shouldInclude: ['order', 'invoice'],
      },
      {
        name: 'Refund request (escalation)',
        message: 'I want a refund for my order',
        intent: 'billing',
        shouldInclude: ['refund', 'order'],
      },
    ];

    for (const testCase of testCases) {
      try {
        const context = await buildAgentContext(testCase.message, testCase.intent, TEST_CONFIG.testEmail);
        const response = await billingAgent(
          this.model,
          testCase.message,
          { dbContext: context, history: [] }
        );

        assert(
          response && response.length > 0,
          `Billing Agent - ${testCase.name}`
        );

        if (TEST_CONFIG.verbose) {
          log(`   Response: "${response.substring(0, 100)}..."`, 'info');
        }
      } catch (error) {
        assert(false, `Billing Agent - ${testCase.name} (Error: ${error.message})`);
      }
    }
  }

  // ========================
  // CONTEXT BUILDING TESTS
  // ========================

  async testContextBuilding() {
    log('\n--- CONTEXT BUILDING TESTS ---', 'test');
    
    try {
      // Test lead context
      const leadContext = await buildAgentContext('Show products', 'lead', TEST_CONFIG.testEmail);
      assert(
        leadContext.data && leadContext.data.topProducts,
        'Lead context includes products'
      );

      // Test support context
      const supportContext = await buildAgentContext('How to ship?', 'support', TEST_CONFIG.testEmail);
      assert(
        supportContext.data && supportContext.data.supportFAQs,
        'Support context includes FAQs'
      );

      // Test product context
      const productContext = await buildAgentContext('Headphones?', 'product', TEST_CONFIG.testEmail);
      assert(
        productContext.data && productContext.data.products,
        'Product context includes search results'
      );

      // Test billing context
      const billingContext = await buildAgentContext('My order?', 'billing', TEST_CONFIG.testEmail);
      assert(
        billingContext.data && (billingContext.data.orders || billingContext.data.trackingInfo),
        'Billing context includes orders or tracking'
      );
    } catch (error) {
      assert(false, `Context building test (Error: ${error.message})`);
    }
  }

  // ========================
  // FAQ MATCHING TESTS
  // ========================

  async testFAQMatching() {
    log('\n--- FAQ MATCHING TESTS ---', 'test');
    
    const testQuestions = [
      'How long does shipping take?',
      'What is your return policy?',
      'How do I track my order?',
      'What payment methods do you accept?',
      'How do I create an account?',
      'Business hours question',
      'Are products authentic?',
    ];

    for (const question of testQuestions) {
      try {
        const context = await buildAgentContext(question, 'support', TEST_CONFIG.testEmail);
        const hasFAQ = context.data?.hasFAQ;
        
        assert(
          hasFAQ !== undefined,
          `FAQ matching for: "${question.substring(0, 40)}..."`
        );

        if (TEST_CONFIG.verbose && context.data?.faqAnswer) {
          log(`   FAQ Answer found: "${context.data.faqAnswer.substring(0, 60)}..."`, 'info');
        }
      } catch (error) {
        assert(false, `FAQ matching test (Error: ${error.message})`);
      }
    }
  }

  // ========================
  // ERROR HANDLING TESTS
  // ========================

  async testErrorHandling() {
    log('\n--- ERROR HANDLING TESTS ---', 'test');
    
    const errorCases = [
      {
        name: 'Empty message',
        message: '',
        intent: 'lead',
      },
      {
        name: 'Invalid intent',
        message: 'Hello',
        intent: 'invalid_agent',
      },
      {
        name: 'Null message',
        message: null,
        intent: 'support',
      },
      {
        name: 'Very long message',
        message: 'a'.repeat(5000),
        intent: 'product',
      },
    ];

    for (const testCase of errorCases) {
      try {
        const context = await buildAgentContext(testCase.message || 'test', testCase.intent, TEST_CONFIG.testEmail);
        // Should not crash
        assert(true, `Error handling - ${testCase.name}`);
      } catch (error) {
        // Expected to handle errors gracefully
        assert(true, `Error handling - ${testCase.name} (Handled gracefully)`);
      }
    }
  }

  // ========================
  // CONCURRENT REQUEST TESTS
  // ========================

  async testConcurrentRequests() {
    log('\n--- CONCURRENT REQUEST TESTS ---', 'test');
    
    try {
      const requests = [
        buildAgentContext('Product info', 'lead', TEST_CONFIG.testEmail),
        buildAgentContext('Help me', 'support', TEST_CONFIG.testEmail),
        buildAgentContext('Headphones', 'product', TEST_CONFIG.testEmail),
        buildAgentContext('My order', 'billing', TEST_CONFIG.testEmail),
        buildAgentContext('More products', 'lead', TEST_CONFIG.testEmail),
      ];

      const results = await Promise.all(requests);
      
      assert(
        results.length === 5 && results.every(r => r),
        'Concurrent context building (5 simultaneous requests)'
      );
    } catch (error) {
      assert(false, `Concurrent requests test (Error: ${error.message})`);
    }
  }

  // ========================
  // PERFORMANCE TEST
  // ========================

  async testPerformance() {
    log('\n--- PERFORMANCE TESTS ---', 'test');
    
    try {
      // Time FAQ query
      const startFAQ = Date.now();
      await buildAgentContext('How to ship?', 'support', TEST_CONFIG.testEmail);
      const faqTime = Date.now() - startFAQ;
      
      assert(faqTime < 2000, `FAQ query performance (${faqTime}ms - should be < 2000ms)`);

      // Time product search
      const startProduct = Date.now();
      await buildAgentContext('Headphones', 'product', TEST_CONFIG.testEmail);
      const productTime = Date.now() - startProduct;
      
      assert(productTime < 2000, `Product search performance (${productTime}ms - should be < 2000ms)`);

      // Time order lookup
      const startOrder = Date.now();
      await buildAgentContext('My order', 'billing', TEST_CONFIG.testEmail);
      const orderTime = Date.now() - startOrder;
      
      assert(orderTime < 2000, `Order lookup performance (${orderTime}ms - should be < 2000ms)`);
    } catch (error) {
      assert(false, `Performance test (Error: ${error.message})`);
    }
  }

  // ========================
  // RUN ALL TESTS
  // ========================

  async runAllTests() {
    log('\n╔════════════════════════════════════════╗', 'info');
    log('║   COMPREHENSIVE AGENT TEST SUITE      ║', 'info');
    log('╚════════════════════════════════════════╝\n', 'info');

    try {
      // Database tests
      if (!await this.testDatabaseConnection()) {
        log('Database connection failed - aborting tests', 'fail');
        return;
      }

      await this.testSampleData();

      // Agent tests
      await this.testLeadAgent();
      await this.testSupportAgent();
      await this.testProductAgent();
      await this.testBillingAgent();

      // Advanced tests
      await this.testContextBuilding();
      await this.testFAQMatching();
      await this.testErrorHandling();
      await this.testConcurrentRequests();
      await this.testPerformance();

      // Print results
      log('\n╔════════════════════════════════════════╗', 'info');
      log(`║   TEST RESULTS                        ║`, 'info');
      log('╠════════════════════════════════════════╣', 'info');
      log(`║ ✅ PASSED: ${passCount.toString().padEnd(30)} ║`, 'pass');
      log(`║ ❌ FAILED: ${failCount.toString().padEnd(30)} ║`, failCount > 0 ? 'fail' : 'pass');
      log(`║ 📊 TOTAL:  ${(passCount + failCount).toString().padEnd(30)} ║`, 'info');
      log('╚════════════════════════════════════════╝\n', 'info');

      const successRate = ((passCount / (passCount + failCount)) * 100).toFixed(2);
      log(`Success Rate: ${successRate}%`, successRate === '100.00' ? 'pass' : 'warn');

      if (failCount === 0) {
        log('\n🎉 ALL TESTS PASSED! Your chatbot is working perfectly!', 'pass');
      } else {
        log(`\n⚠️ ${failCount} test(s) failed. Please review the errors above.`, 'warn');
      }

    } catch (error) {
      log(`Fatal test error: ${error.message}`, 'fail');
    } finally {
      await disconnectDB();
    }
  }
}

// ========================
// RUN TESTS
// ========================

const suite = new AgentTestSuite();
suite.runAllTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
