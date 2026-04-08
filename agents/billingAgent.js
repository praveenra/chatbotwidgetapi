/**
 * Billing Agent - Handles billing and payment inquiries
 * Manages invoices, subscriptions, and payment questions
 * Now with MongoDB integration for order and payment data
 */

export async function billingAgent(model, message, context = {}) {
  const historyContext = formatHistory(context.conversationHistory);
  const dbContext = context.dbContext || {};

  // Check if we have a matching FAQ
  if (dbContext.data?.faq) {
    return `Regarding your question:\n\n**${dbContext.data.faq.question}**\n\n${dbContext.data.faq.answer}\n\nIf you need further assistance or a refund, I'm connecting you with a billing specialist.`;
  }

  // Build order context
  let orderInfo = '';
  if (dbContext.data?.recentOrder) {
    const order = dbContext.data.recentOrder;
    orderInfo = `\n\nYour Recent Order (#${order.orderNumber}):
- Total: $${order.total}
- Status: ${order.status}
- Payment: ${order.paymentStatus}`;

    if (dbContext.data?.tracking) {
      orderInfo += `\n- Tracking: ${dbContext.data.tracking.trackingNumber}
- Location: ${dbContext.data.tracking.location}`;
    }
  }

  const prompt = `
You are a BILLING & PAYMENT specialist for our ecommerce company.

Your responsibilities:
- Help with invoice inquiries
- Explain subscription plans
- Assist with payment issues
- Handle refund requests professionally
- Check order status and tracking
- Be empathetic and solution-focused
${orderInfo}

IMPORTANT DISCLAIMER: For complex billing issues or refunds requiring approval, escalate to a human billing specialist.

Conversation history:
${historyContext}

Current user question: ${message}

If the issue requires a refund approval or involves sensitive billing data, respond with:
"I can help with this, but for your security and to ensure quick resolution, I'm connecting you with a billing specialist. They'll be with you shortly."

Otherwise, provide helpful information about orders, payments, and next steps. Reference their actual order data when available.`;

  const result = await model.generateContent(prompt);
  const response = typeof result === 'string' ? result : result.response.text();

  // Return response with escalation flag attached
  return {
    reply: response,
    includesEscalationFlag:
      response.toLowerCase().includes("refund") ||
      response.toLowerCase().includes("specialist") ||
      response.toLowerCase().includes("escalat"),
  };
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
