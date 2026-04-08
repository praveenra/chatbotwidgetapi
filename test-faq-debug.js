import { findFAQByQuestion } from './db/dbUtils.js';
import { connectDB, FAQ } from './db/database.js';

async function test() {
  await connectDB();
  
  // Test keyword matching directly
  const rawKeywords = "Are products authentic?".toLowerCase().split(' ');
  console.log('Raw keywords:', rawKeywords);
  
  const cleanedKeywords = "Are products authentic?"
    .toLowerCase()
    .replace(/[?,!.;:]/g, '')
    .split(' ')
    .filter(k => k.length > 0);
  console.log('Cleaned keywords:', cleanedKeywords);
  
  const keywordMatches = await FAQ.find({
    keywords: { $in: cleanedKeywords },
    active: true,
  });
  console.log('FAQ records with matching keywords:', keywordMatches.length);
  keywordMatches.forEach(faq => {
    console.log(`  - ${faq.question} (keywords: ${faq.keywords.join(', ')})`);
  });
  
  // Test 1: Without "your"
  const faq1 = await findFAQByQuestion('Are products authentic?');
  console.log('\nTest 1 - "Are products authentic?":');
  console.log('  Result:', faq1 ? 'FOUND - ' + faq1.question : 'NOT FOUND');
  
  // Test 2: With "your"
  const faq2 = await findFAQByQuestion('Are your products authentic?');
  console.log('\nTest 2 - "Are your products authentic?":');
  console.log('  Result:', faq2 ? 'FOUND - ' + faq2.question : 'NOT FOUND');
  
  // Test 3: Just "authentic"
  const faq3 = await findFAQByQuestion('authentic');
  console.log('\nTest 3 - "authentic":');
  console.log('  Result:', faq3 ? 'FOUND - ' + faq3.question : 'NOT FOUND');
  
  process.exit(0);
}

test().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
