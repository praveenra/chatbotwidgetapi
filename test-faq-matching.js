import { findFAQByQuestion } from './db/dbUtils.js';
import { connectDB } from './db/database.js';

async function runFAQTests() {
  await connectDB();

  const testCases = [
    { question: 'Are products authentic?', shouldFind: true, description: 'Question without "your" (keyword matching)' },
    { question: 'Are your products authentic?', shouldFind: true, description: 'Exact FAQ question' },
    { question: 'authentic', shouldFind: true, description: 'Single keyword' },
    { question: 'What payment methods do you accept?', shouldFind: true, description: 'Exact payment question' },
    { question: 'How do I pay?', shouldFind: true, description: 'Payment question (keyword matching)' },
    { question: 'How can I return a product?', shouldFind: true, description: 'Return question (keyword matching)' },
    { question: 'What is your return policy?', shouldFind: true, description: 'Exact return policy question' },
    { question: 'How long does shipping take?', shouldFind: true, description: 'Delivery time question (keyword matching)' },
    { question: 'Can I track my order?', shouldFind: true, description: 'Exact tracking question' },
    { question: 'Where is my order?', shouldFind: true, description: 'Tracking question (keyword matching)' },
  ];

  let passed = 0;
  let failed = 0;

  console.log('\n' + '='.repeat(60));
  console.log('FAQ MATCHING TEST SUITE');
  console.log('='.repeat(60) + '\n');

  for (const testCase of testCases) {
    const faq = await findFAQByQuestion(testCase.question);
    const found = faq !== null;
    const success = found === testCase.shouldFind;

    if (success) {
      passed++;
      console.log(`✅ PASS: "${testCase.question}"`);
      console.log(`   Description: ${testCase.description}`);
      if (faq) {
        console.log(`   Found FAQ: "${faq.question}"`);
      }
    } else {
      failed++;
      console.log(`❌ FAIL: "${testCase.question}"`);
      console.log(`   Description: ${testCase.description}`);
      console.log(`   Expected to find: ${testCase.shouldFind}, but found: ${found}`);
    }
    console.log();
  }

  console.log('='.repeat(60));
  console.log(`\nRESULTS: ${passed} passed, ${failed} failed out of ${testCases.length} tests`);
  console.log(`Success rate: ${((passed / testCases.length) * 100).toFixed(2)}%\n`);

  if (failed > 0) {
    console.log(`⚠️  ${failed} test(s) failed.`);
  } else {
    console.log('✅ All FAQ matching tests passed!');
  }

  process.exit(failed > 0 ? 1 : 0);
}

runFAQTests().catch((err) => {
  console.error('Test suite error:', err);
  process.exit(1);
});
