import express from "express";
import http from "http";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { detectIntent } from "./utils/intentClassifier.js";
import { routeToAgent, getAvailableAgents } from "./agents/agentManager.js";
import sessionManager from "./managers/sessionManager.js";
import GeminiService from "./services/geminiService.js";
import { connectDB } from "./db/database.js";
import { buildAgentContext } from "./db/dbUtils.js";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = http.createServer(app);

// Initialize MongoDB connection
await connectDB();

// Serve static files
app.use(express.static(__dirname));

// Serve widget.js with proper CORS headers
app.get("/widget.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(`${__dirname}/widget.js`);
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    agents: getAvailableAgents(),
    activeSessions: sessionManager.getAllSessions().length,
  });
});

// ✅ Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// Initialize Gemini model
const model = new GeminiService(process.env.GEMINI_API_KEY);

// ✅ Socket connection with multi-agent support
io.on("connection", (socket) => {
  console.log("🔗 User connected:", socket.id);

  socket.on("user_message", async (message) => {
    try {
      console.log(`👤 User [${socket.id}]: ${message}`);

      // Get user session with conversation history
      const session = sessionManager.getSession(socket.id);

      // Detect intent using LLM (with context)
      const intent = await detectIntent(message, model, {
        history: session.conversationHistory,
      });

      console.log(`🎯 Detected intent: ${intent}`);

      // Build rich context from database
      const dbContext = await buildAgentContext(message, intent);

      // Add user message to history
      sessionManager.addMessage(socket.id, "user", message);

      // Route to appropriate agent with enhanced context
      const agentResponse = await routeToAgent({
        model,
        message,
        intent,
        userId: socket.id,
        context: {
          history: session.conversationHistory,
          previousAgents: session.previousAgents,
          dbContext: dbContext, // Add database context
        },
      });

      // Update session with agent info
      sessionManager.setCurrentAgent(socket.id, agentResponse.agent);
      sessionManager.addMessage(socket.id, "bot", agentResponse.reply, agentResponse.agent);

      // Send response with metadata
      socket.emit("bot_message", {
        text: agentResponse.reply,
        agent: agentResponse.agent,
        timestamp: agentResponse.timestamp,
        shouldEscalate: agentResponse.shouldEscalate || false,
        hasFAQ: dbContext.data?.hasFAQ || false,
      });

      console.log(`🤖 Agent [${agentResponse.agent}]: Response sent`);

    } catch (error) {
      console.error("❌ Error:", error);
      socket.emit("bot_message", {
        text: "I apologize, but I encountered an error. Please try again.",
        agent: "error",
        error: error.message,
      });
    }
  });

  // Get conversation summary
  socket.on("get_summary", () => {
    try {
      const summary = sessionManager.getConversationSummary(socket.id);
      socket.emit("summary", summary);
    } catch (error) {
      console.error("Error getting summary:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log("👋 User disconnected:", socket.id);
    const summary = sessionManager.getConversationSummary(socket.id);
    console.log(`   Session summary: ${summary.messageCount} messages, agents: ${summary.previousAgents.join(", ") || "none"}`);
    sessionManager.deleteSession(socket.id);
  });
});

// ✅ Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Available agents: ${getAvailableAgents().join(", ")}`);
});