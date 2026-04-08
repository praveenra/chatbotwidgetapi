import { connectDB, FAQ } from './db/database.js';

async function listAllFAQs() {
  await connectDB();
  
  const faqs = await FAQ.find({});
  
  console.log('\n' + '='.repeat(70));
  console.log('ALL FAQs IN DATABASE');
  console.log('='.repeat(70) + '\n');
  
  faqs.forEach((faq, index) => {
    console.log(`${index + 1}. "${faq.question}"`);
    console.log(`   Keywords: ${faq.keywords.join(', ')}`);
    console.log();
  });
  
  console.log('='.repeat(70));
  console.log(`Total FAQs: ${faqs.length}`);
  
  process.exit(0);
}

listAllFAQs().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
