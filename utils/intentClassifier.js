/**
 * Enhanced Intent Classifier - Uses LLM for better accuracy
 * Falls back to keyword matching if LLM fails
 */

const INTENTS = ["lead", "support", "product", "billing", "escalation"];

const KEYWORDS = {
  lead: ["price", "pricing", "buy", "purchase", "demo", "sales", "interested", "cost"],
  support: ["issue", "problem", "help", "support", "error", "bug", "not working", "crash"],
  product: ["how to", "tutorial", "feature", "guide", "documentation", "what is", "explain"],
  billing: ["invoice", "payment", "refund", "subscription", "charge", "billing", "account"],
  escalation: ["human", "agent", "manager", "speak to", "angry", "frustrated", "unhappy"],
};

/**
 * Detect intent using LLM (with keyword fallback)
 * @param {string} message - User message
 * @param {Object} model - Gemini model instance
 * @param {Object} context - Previous conversation context
 * @returns {Promise<Object>} - { intent, confidence }
 */
export async function detectIntentWithLLM(message, model, context = {}) {
  try {
    const conversationContext = context.history 
      ? `\nPrevious messages:\n${context.history.slice(-3).map(m => `${m.role}: ${m.content}`).join('\n')}` 
      : "";

    const prompt = `
You are an intent classifier for a multi-agent chatbot.

Classify the following user message into one of these categories:
- "lead": User asking about pricing, demos, sales, or interested in products
- "support": User reporting issues, bugs, or asking for technical help
- "product": User asking how to use features, tutorials, or documentation
- "billing": User asking about invoices, payments, refunds, or subscriptions
- "escalation": User wants to speak to a human agent

Context:${conversationContext}

User message: "${message}"

Respond ONLY with JSON (no other text):
{
  "intent": "<one of the above>",
  "confidence": <0.0 to 1.0>,
  "reasoning": "<brief reason>"
}`;

    const result = await model.generateContent(prompt);
    const responseText = typeof result === 'string' 
      ? result 
      : result.response.text();

    // Parse JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        intent: INTENTS.includes(parsed.intent) ? parsed.intent : "support",
        confidence: parsed.confidence || 0.5,
        method: "llm",
      };
    }
  } catch (error) {
    console.warn("LLM intent detection failed, using keyword fallback:", error.message);
  }

  // Fallback to keyword-based detection
  return detectIntentByKeywords(message);
}

/**
 * Keyword-based intent detection (fallback)
 * @param {string} message - User message
 * @returns {Object} - { intent, confidence, method }
 */
export function detectIntentByKeywords(message) {
  const text = message.toLowerCase();
  const scores = {};

  // Score each intent based on keyword matches
  for (const [intent, keywords] of Object.entries(KEYWORDS)) {
    const matches = keywords.filter(kw => text.includes(kw)).length;
    scores[intent] = matches;
  }

  // Get intent with highest score
  const intent = Object.keys(scores).reduce((a, b) =>
    scores[a] > scores[b] ? a : b
  ) || "support";

  return {
    intent,
    confidence: Math.min(scores[intent] / 5, 1.0),
    method: "keyword",
  };
}

/**
 * Quick intent detection - LLM first, then keyword fallback
 * @param {string} message - User message
 * @param {Object} model - Gemini model
 * @param {Object} context - Conversation context
 * @returns {Promise<string>} - Intent name
 */
export async function detectIntent(message, model, context = {}) {
  const result = await detectIntentWithLLM(message, model, context);
  console.log(`Intent: ${result.intent} (confidence: ${result.confidence}, method: ${result.method})`);
  return result.intent;
}