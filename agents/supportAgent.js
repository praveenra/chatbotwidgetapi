/**
 * Support Agent - Customer support and issue resolution
 * Helps resolve technical issues and customer problems
 * Now with MongoDB integration for FAQ and order tracking
 */

export async function supportAgent(model, message, context = {}) {
  const historyContext = formatHistory(context.conversationHistory);
  const dbContext = context.dbContext || {};

  // Check if we have a matching FAQ
  if (dbContext.data?.faq) {
    return `Based on our knowledge base:\n\n**${dbContext.data.faq.question}**\n\n${dbContext.data.faq.answer}\n\nDoes this answer your question? If you need further assistance, I'm here to help!`;
  }

  // Build order context if available
  let orderContext = '';
  if (dbContext.data?.userOrders && dbContext.data.userOrders.length > 0) {
    const lastOrder = dbContext.data.userOrders[0];
    orderContext = `\n\nYour recent order (#${lastOrder.orderNumber}): Status - ${lastOrder.status}`;
  }

  const prompt = `
You are a CUSTOMER SUPPORT specialist for an ecommerce company.

Your responsibilities:
- Listen carefully to customer issues
- Provide step-by-step solutions
- Be polite, clear, and helpful
- Offer order and tracking help when relevant
- Escalate to human agent if issue is complex
- Maintain professional, empathetic tone
${orderContext}

Conversation history:
${historyContext}

Current user issue: ${message}

Check our FAQ knowledge base first. Provide a helpful, empathetic response with clear solution steps. If the issue seems complex or requires escalation, mention it.`;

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