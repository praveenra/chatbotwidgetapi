/**
 * Session Manager - Maintains user context and conversation history
 * Allows agents to access user context across multiple messages
 */

class SessionManager {
  constructor() {
    this.sessions = new Map();
    this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
  }

  /**
   * Get or create a user session
   * @param {string} userId - Socket or user ID
   * @returns {Object} - Session object
   */
  getSession(userId) {
    if (!this.sessions.has(userId)) {
      this.createSession(userId);
    } else {
      // Reset timeout on each access
      const session = this.sessions.get(userId);
      clearTimeout(session.timeoutId);
      this.resetSessionTimeout(userId);
    }

    return this.sessions.get(userId);
  }

  /**
   * Create a new session
   * @param {string} userId - Socket or user ID
   */
  createSession(userId) {
    const session = {
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      conversationHistory: [],
      currentAgent: null,
      previousAgents: [],
      metadata: {},
      timeoutId: null,
    };

    this.sessions.set(userId, session);
    this.resetSessionTimeout(userId);

    console.log(`Session created for user: ${userId}`);
  }

  /**
   * Add message to conversation history
   * @param {string} userId - User ID
   * @param {string} role - "user" or "bot"
   * @param {string} content - Message content
   * @param {string} agent - Agent name (optional)
   */
  addMessage(userId, role, content, agent = null) {
    const session = this.getSession(userId);

    session.conversationHistory.push({
      role,
      content,
      agent,
      timestamp: new Date().toISOString(),
    });

    // Keep only last 20 messages to avoid memory issues
    if (session.conversationHistory.length > 20) {
      session.conversationHistory.shift();
    }

    session.updatedAt = new Date();
  }

  /**
   * Update current agent
   * @param {string} userId - User ID
   * @param {string} agent - Agent name
   */
  setCurrentAgent(userId, agent) {
    const session = this.getSession(userId);
    if (session.currentAgent !== agent) {
      session.previousAgents.push(session.currentAgent);
      session.currentAgent = agent;
    }
  }

  /**
   * Get conversation summary
   * @param {string} userId - User ID
   * @returns {Object} - Summary of conversation
   */
  getConversationSummary(userId) {
    const session = this.getSession(userId);
    return {
      messageCount: session.conversationHistory.length,
      currentAgent: session.currentAgent,
      previousAgents: session.previousAgents,
      duration: new Date() - session.createdAt,
      lastMessage: session.conversationHistory[session.conversationHistory.length - 1],
    };
  }

  /**
   * Delete session
   * @param {string} userId - User ID
   */
  deleteSession(userId) {
    const session = this.sessions.get(userId);
    if (session && session.timeoutId) {
      clearTimeout(session.timeoutId);
    }
    this.sessions.delete(userId);
    console.log(`Session deleted for user: ${userId}`);
  }

  /**
   * Reset session timeout
   * @param {string} userId - User ID
   * @private
   */
  resetSessionTimeout(userId) {
    const session = this.sessions.get(userId);
    if (!session) return;

    const timeoutId = setTimeout(() => {
      console.log(`Session timeout for user: ${userId}`);
      this.deleteSession(userId);
    }, this.sessionTimeout);

    session.timeoutId = timeoutId;
  }

  /**
   * Get all active sessions (for debugging)
   * @returns {Array} - List of active sessions
   */
  getAllSessions() {
    return Array.from(this.sessions.values()).map(session => ({
      userId: session.userId,
      messageCount: session.conversationHistory.length,
      currentAgent: session.currentAgent,
      createdAt: session.createdAt,
    }));
  }
}

export default new SessionManager();
