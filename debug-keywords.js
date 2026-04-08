import { connectDB, FAQ } from './db/database.js';

async function debugTracking() {
  await connectDB();
  
  const faq = await FAQ.findOne({ question: 'Can I track my order?' });
  
  console.log('\nFAQ:', faq.question);
  console.log('Keywords:', faq.keywords);
  console.log('Keywords array:', JSON.stringify(faq.keywords));
  
  const userQuestion = 'Where is my order?';
  const keywords = userQuestion
    .toLowerCase()
    .replace(/[?,!.;:]/g, '')
    .split(' ')
    .filter(k => k.length > 0);
  
  console.log('\nUser question:', userQuestion);
  console.log('Extracted keywords:', keywords);
  
  console.log('\nMatching check:');
  faq.keywords.forEach(kw => {
    const matches = keywords.some(uk => uk === kw);
    console.log(`  "${kw}" in ${JSON.stringify(keywords)}? ${matches}`);
  });
  
  process.exit(0);
}

debugTracking().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
