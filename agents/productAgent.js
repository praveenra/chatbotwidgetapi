/**
 * Product Agent - Answers questions about product features
 * Helps users understand how to use products
 * Now with MongoDB integration for actual product data
 */

export async function productAgent(model, message, context = {}) {
  const historyContext = formatHistory(context.conversationHistory);
  const dbContext = context.dbContext || {};

  // Check if we have a matching FAQ about product
  if (dbContext.data?.faq) {
    return `Here's what we know about this:\n\n**${dbContext.data.faq.question}**\n\n${dbContext.data.faq.answer}\n\nWould you like to know more details?`;
  }

  // Build product context from search results
  let productInfo = '';
  if (dbContext.data?.searchResults && dbContext.data.searchResults.length > 0) {
    const products = dbContext.data.searchResults.slice(0, 3);
    productInfo = '\n\nRelevant Products:\n' +
      products
        .map(p => `
• **${p.name}** - $${p.price}
  Rating: ${p.rating}⭐ (${p.reviews} reviews)
  Features: ${p.features.join(', ')}`)
        .join('\n');
  }

  const prompt = `
You are a PRODUCT SPECIALIST assistant for our ecommerce company.

Your responsibilities:
- Explain product features clearly
- Provide tutorials and guides
- Answer "how to" questions
- Share best practices
- Recommend relevant products
- Be helpful and detail-oriented
${productInfo}

Conversation history:
${historyContext}

Current user question: ${message}

Provide helpful, clear answer with step-by-step guidance if needed. Reference actual products from our database when relevant.`;

  const result = await model.generateContent(prompt);
  return typeof result === 'string' ? result : result.response.text();
}

/**
 * Format conversation history
 */
function formatHistory(history = []) {
  if (!history || history.length === 0) {
    return "No previous conversation";
  }
  return history
    .slice(-5)
    .map(msg => `${msg.role}: ${msg.content}`)
    .join('\n');
}
