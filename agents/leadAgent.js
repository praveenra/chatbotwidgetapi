/**
 * Lead Agent - Sales and lead generation
 * Converts users into leads by asking for contact info
 * Now with MongoDB integration for product data
 */

export async function leadAgent(model, message, context = {}) {
  const historyContext = formatHistory(context.conversationHistory);
  const dbContext = context.dbContext || {};
  
  // Get product recommendations from database
  let productInfo = '';
  if (dbContext.data?.topProducts && dbContext.data.topProducts.length > 0) {
    productInfo = '\n\nAvailable Products:\n' +
      dbContext.data.topProducts
        .map(p => `- ${p.name}: $${p.price} (Rating: ${p.rating}⭐)`)
        .join('\n');
  }

  // If there's a matching FAQ, use it
  if (dbContext.data?.faq) {
    return `Here's what our database shows about your question:\n\n${dbContext.data.faq.answer}\n\nWould you like to know more about our products or would you like to schedule a demo?`;
  }

  const prompt = `
You are a SALES assistant for our ecommerce company.

Your goals:
- Understand customer needs
- Present relevant solutions
- Show pricing and product info
- Ask for name, email, phone when appropriate
- Be friendly and persuasive
- Offer demos when interested
${productInfo}

Conversation history:
${historyContext}

Current user question: ${message}

Respond naturally and try to move towards getting their contact information for follow-up. Reference actual products when relevant.`;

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