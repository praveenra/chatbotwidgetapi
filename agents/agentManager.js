/**
 * Agent Manager - Routes messages to appropriate agent
 * Handles agent selection, context, and response aggregation
 */

import { leadAgent } from "./leadAgent.js";
import { supportAgent } from "./supportAgent.js";
import { productAgent } from "./productAgent.js";
import { billingAgent } from "./billingAgent.js";

const agents = {
  lead: leadAgent,
  support: supportAgent,
  product: productAgent,
  billing: billingAgent,
};

/**
 * Route message to appropriate agent
 * @param {Object} params - { model, message, intent, userId, context }
 * @returns {Promise<Object>} - { reply, agent, confidence }
 */
export async function routeToAgent({
  model,
  message,
  intent,
  userId,
  context = {},
}) {
  try {
    // Get the agent function
    const agentFunc = agents[intent] || agents.support;

    // Prepare context with conversation history
    const agentContext = {
      userId,
      conversationHistory: context.history || [],
      previousAgents: context.previousAgents || [],
      timestamp: new Date().toISOString(),
    };

    // Call the agent
    const response = await agentFunc(model, message, agentContext);

    return {
      reply: typeof response === 'string' ? response : response.reply || response,
      agent: intent,
      timestamp: new Date().toISOString(),
      shouldEscalate: typeof response === 'object' ? response.includesEscalationFlag : false,
    };
  } catch (error) {
    console.error("Agent routing error:", error);
    return {
      reply: "I apologize, but I encountered an error. Please try again.",
      agent: "error",
      error: error.message,
    };
  }
}

/**
 * Get available agents
 */
export function getAvailableAgents() {
  return Object.keys(agents);
}

/**
 * Register a custom agent
 */
export function registerAgent(name, agentFunction) {
  agents[name] = agentFunction;
  console.log(`Agent registered: ${name}`);
}
