/**
 * Socket Integration Tests
 * Tests the real-time communication between frontend and backend
 */

import io from 'socket.io-client';

// ========================
// TEST CONFIGURATION
// ========================

const BACKEND_URL = 'http://localhost:4000';
const TEST_TIMEOUT = 5000;

let passCount = 0;
let failCount = 0;
let testResults = [];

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
    socket: '🔌',
  };
  console.log(`${icons[type]} ${message}`);
};

const assert = (condition, message) => {
  if (condition) {
    log(`PASS: ${message}`, 'pass');
    passCount++;
    testResults.push({ message, result: 'PASS' });
    return true;
  } else {
    log(`FAIL: ${message}`, 'fail');
    failCount++;
    testResults.push({ message, result: 'FAIL' });
    return false;
  }
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ========================
// SOCKET TEST SUITE
// ========================

class SocketTestSuite {
  constructor() {
    this.socket = null;
    this.receivedMessages = [];
  }

  async connect() {
    return new Promise((resolve) => {
      log('Connecting to backend...', 'socket');
      this.socket = io(BACKEND_URL, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5
      });

      this.socket.on('connect', () => {
        log('Connected to backend socket', 'pass');
        resolve(true);
      });

      this.socket.on('bot_message', (data) => {
        this.receivedMessages.push(data);
        log(`Received: "${data.text?.substring(0, 50)}..."`, 'info');
      });

      this.socket.on('error', (error) => {
        log(`Socket error: ${error}`, 'fail');
      });

      this.socket.on('disconnect', () => {
        log('Disconnected from backend', 'warn');
      });

      setTimeout(() => resolve(false), TEST_TIMEOUT);
    });
  }

  async sendMessage(message, intent = null) {
    return new Promise((resolve) => {
      this.receivedMessages = [];
      
      const payload = intent ? { message, intent } : { message };
      
      this.socket.emit('user_message', payload);
      
      setTimeout(() => {
        if (this.receivedMessages.length > 0) {
          resolve(this.receivedMessages[0]);
        } else {
          resolve(null);
        }
      }, TEST_TIMEOUT);
    });
  }

  disconnect() {
    if (this.socket && this.socket.connected) {
      this.socket.disconnect();
      log('Disconnected from backend', 'info');
    }
  }

  // ========================
  // CONNECTION TESTS
  // ========================

  async testConnection() {
    log('\n--- CONNECTION TESTS ---', 'test');
    
    assert(this.socket !== null, 'Socket instance created');
    assert(this.socket.connected, 'Connected to backend');
  }

  // ========================
  // LEAD AGENT TESTS
  // ========================

  async testLeadAgent() {
    log('\n--- LEAD AGENT SOCKET TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Product inquiry',
        message: 'What products do you have?',
        intent: 'lead',
        shouldContain: ['product', 'available'],
      },
      {
        name: 'Pricing inquiry',
        message: 'How much do your products cost?',
        intent: 'lead',
        shouldContain: ['price', '$'],
      },
      {
        name: 'Best sellers',
        message: 'Show me your best selling products',
        intent: 'lead',
        shouldContain: ['product', 'popular'],
      },
    ];

    for (const testCase of testCases) {
      const response = await this.sendMessage(testCase.message, testCase.intent);
      
      const hasContent = response && response.text && response.text.length > 0;
      const hasExpectedWords = testCase.shouldContain.some(word =>
        response?.text?.toLowerCase().includes(word.toLowerCase())
      );

      assert(
        hasContent && hasExpectedWords,
        `Lead Agent - ${testCase.name}`
      );
    }
  }

  // ========================
  // SUPPORT AGENT TESTS
  // ========================

  async testSupportAgent() {
    log('\n--- SUPPORT AGENT SOCKET TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Shipping time (FAQ)',
        message: 'How long does shipping take?',
        intent: 'support',
      },
      {
        name: 'Return policy (FAQ)',
        message: 'What is your return policy?',
        intent: 'support',
      },
      {
        name: 'Payment methods (FAQ)',
        message: 'What payment methods do you accept?',
        intent: 'support',
      },
    ];

    for (const testCase of testCases) {
      const response = await this.sendMessage(testCase.message, testCase.intent);
      
      assert(
        response && response.text && response.text.length > 0,
        `Support Agent - ${testCase.name}`
      );
    }
  }

  // ========================
  // PRODUCT AGENT TESTS
  // ========================

  async testProductAgent() {
    log('\n--- PRODUCT AGENT SOCKET TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Headphones search',
        message: 'Tell me about headphones',
        intent: 'product',
      },
      {
        name: 'Smart watch query',
        message: 'Do you have smart watches?',
        intent: 'product',
      },
      {
        name: 'Electronics category',
        message: 'Show me electronics',
        intent: 'product',
      },
    ];

    for (const testCase of testCases) {
      const response = await this.sendMessage(testCase.message, testCase.intent);
      
      assert(
        response && response.text && response.text.length > 0,
        `Product Agent - ${testCase.name}`
      );
    }
  }

  // ========================
  // BILLING AGENT TESTS
  // ========================

  async testBillingAgent() {
    log('\n--- BILLING AGENT SOCKET TESTS ---', 'test');
    
    const testCases = [
      {
        name: 'Order tracking',
        message: 'Where is my order?',
        intent: 'billing',
      },
      {
        name: 'Tracking number',
        message: 'Can you give me my tracking number?',
        intent: 'billing',
      },
      {
        name: 'Delivery time',
        message: 'When will my order be delivered?',
        intent: 'billing',
      },
    ];

    for (const testCase of testCases) {
      const response = await this.sendMessage(testCase.message, testCase.intent);
      
      assert(
        response && response.text && response.text.length > 0,
        `Billing Agent - ${testCase.name}`
      );
    }
  }

  // ========================
  // MESSAGE FORMAT TESTS
  // ========================

  async testMessageFormat() {
    log('\n--- MESSAGE FORMAT TESTS ---', 'test');
    
    const response = await this.sendMessage('Hello', 'lead');
    
    assert(response !== null, 'Response received');
    assert(response.text !== undefined, 'Response has text property');
    assert(typeof response.text === 'string', 'Text is a string');
    assert(response.text.length > 0, 'Text is not empty');
    assert(response.agent !== undefined, 'Response has agent property');
    assert(response.timestamp !== undefined, 'Response has timestamp');
  }

  // ========================
  // MULTI-MESSAGE TESTS
  // ========================

  async testMultiMessage() {
    log('\n--- MULTI-MESSAGE TESTS ---', 'test');
    
    try {
      const msg1 = await this.sendMessage('Show me products', 'lead');
      assert(msg1 !== null, 'First message received');
      
      const msg2 = await this.sendMessage('How much do they cost?', 'lead');
      assert(msg2 !== null, 'Second message received');
      
      const msg3 = await this.sendMessage('Tell me more', 'product');
      assert(msg3 !== null, 'Third message received');
      
      assert(
        msg1 && msg2 && msg3 && msg1.text && msg2.text && msg3.text,
        'Three-message conversation completed'
      );
    } catch (error) {
      assert(false, `Multi-message test (Error: ${error.message})`);
    }
  }

  // ========================
  // CONCURRENT MESSAGE TESTS
  // ========================

  async testConcurrentMessages() {
    log('\n--- CONCURRENT MESSAGE TESTS ---', 'test');
    
    try {
      const messages = [
        this.sendMessage('Products?', 'lead'),
        this.sendMessage('Help me', 'support'),
        this.sendMessage('Headphones?', 'product'),
        this.sendMessage('Order status?', 'billing'),
      ];

      const responses = await Promise.all(messages);
      
      assert(
        responses.every(r => r !== null && r.text && r.text.length > 0),
        'All concurrent messages received responses'
      );
    } catch (error) {
      assert(false, `Concurrent messages test (Error: ${error.message})`);
    }
  }

  // ========================
  // AGENT IDENTIFICATION TESTS
  // ========================

  async testAgentIdentification() {
    log('\n--- AGENT IDENTIFICATION TESTS ---', 'test');
    
    const agentTests = [
      { message: 'Products', intent: 'lead', expectedAgent: 'lead' },
      { message: 'Help', intent: 'support', expectedAgent: 'support' },
      { message: 'Headphones', intent: 'product', expectedAgent: 'product' },
      { message: 'Order', intent: 'billing', expectedAgent: 'billing' },
    ];

    for (const test of agentTests) {
      const response = await this.sendMessage(test.message, test.intent);
      
      assert(
        response && response.agent === test.expectedAgent,
        `Agent identification - ${test.expectedAgent}`
      );
    }
  }

  // ========================
  // ERROR HANDLING TESTS
  // ========================

  async testErrorHandling() {
    log('\n--- ERROR HANDLING TESTS ---', 'test');
    
    // Empty message
    const emptyResponse = await this.sendMessage('');
    assert(
      emptyResponse !== null,
      'Empty message handled gracefully'
    );

    // Very long message
    const longMessage = 'a'.repeat(10000);
    const longResponse = await this.sendMessage(longMessage);
    assert(
      longResponse !== null,
      'Very long message handled'
    );

    // Special characters
    const specialResponse = await this.sendMessage('Hello! 🎉 @#$%');
    assert(
      specialResponse !== null,
      'Special characters handled'
    );
  }

  // ========================
  // RUN ALL TESTS
  // ========================

  async runAllTests() {
    log('\n╔════════════════════════════════════════╗', 'info');
    log('║   SOCKET INTEGRATION TEST SUITE       ║', 'info');
    log('╚════════════════════════════════════════╝\n', 'info');

    try {
      // Connect first
      const connected = await this.connect();
      if (!connected) {
        log('Failed to connect to backend', 'fail');
        log('\nMake sure backend is running on port 4000:', 'warn');
        log('  node server.js', 'info');
        process.exit(1);
      }

      await sleep(500); // Give socket time to settle

      // Run test suites
      await this.testConnection();
      await this.testLeadAgent();
      await this.testSupportAgent();
      await this.testProductAgent();
      await this.testBillingAgent();
      await this.testMessageFormat();
      await this.testMultiMessage();
      await this.testConcurrentMessages();
      await this.testAgentIdentification();
      await this.testErrorHandling();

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
        log('\n🎉 ALL SOCKET TESTS PASSED!', 'pass');
        log('Your chatbot socket communication is working perfectly!', 'pass');
      } else {
        log(`\n⚠️ ${failCount} test(s) failed.`, 'warn');
      }

      // Detailed results
      log('\n📊 DETAILED RESULTS:', 'info');
      testResults.forEach((result, index) => {
        const icon = result.result === 'PASS' ? '✅' : '❌';
        console.log(`${icon} ${index + 1}. ${result.message}`);
      });

    } catch (error) {
      log(`Fatal error: ${error.message}`, 'fail');
    } finally {
      this.disconnect();
      process.exit(failCount > 0 ? 1 : 0);
    }
  }
}

// ========================
// RUN TESTS
// ========================

const suite = new SocketTestSuite();
suite.runAllTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
