/**
 * Chatbot Widget - Standalone embeddable widget
 * Usage: <script src="https://your-url/widget.js"></script>
 *        <script>ChatbotWidget.init({position: 'bottom-right'})</script>
 */

(function (window) {
  "use strict";

  const ChatbotWidget = {
    socketUrl: "https://chatbot-backend.azurewebsites.net", // ← Change to your backend URL
    socket: null,
    container: null,
    isOpen: false,
    messageQueue: [],

    /**
     * Initialize the widget
     */
    init: function (options = {}) {
      options = Object.assign(
        {
          position: "bottom-right",
          theme: "light",
          serverUrl: "https://chatbot-backend.azurewebsites.net", // ← Change to your backend URL
        },
        options
      );

      this.socketUrl = options.serverUrl;

      // Inject styles
      this.injectStyles();

      // Create widget container
      this.createWidget();

      // Connect to socket
      this.connectSocket();

      console.log("ChatbotWidget initialized with options:", options);
    },

    /**
     * Inject CSS styles
     */
    injectStyles: function () {
      const styleId = "chatbot-widget-styles";

      // Check if styles already injected
      if (document.getElementById(styleId)) return;

      const styles = `
        /* Theme Colors */
        :root {
          --primary-color: #6366f1;
          --primary-dark: #4f46e5;
          --secondary-color: #ec4899;
          --success-color: #10b981;
          --danger-color: #ef4444;
          --neutral-50: #f9fafb;
          --neutral-100: #f3f4f6;
          --neutral-200: #e5e7eb;
          --neutral-300: #d1d5db;
          --neutral-400: #9ca3af;
          --neutral-500: #6b7280;
          --neutral-700: #374151;
          --neutral-800: #1f2937;
          --neutral-900: #111827;
        }

        /* Chat Widget Wrapper */
        .chatbot-widget-wrapper {
          position: fixed;
          bottom: 0;
          right: 0;
          z-index: 999999;
          padding: 1rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
            'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
            sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        /* Floating Button */
        .chatbot-floating-btn {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary-color) 0%, var(--secondary-color) 100%);
          color: white;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
          overflow: hidden;
        }

        .chatbot-floating-btn::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.3);
          transform: translate(-50%, -50%);
          transition: width 0.6s, height 0.6s;
        }

        .chatbot-floating-btn:hover::before {
          width: 300px;
          height: 300px;
        }

        .chatbot-floating-btn:hover {
          transform: scale(1.1);
          box-shadow: 0 30px 40px 0 rgba(0, 0, 0, 0.2);
        }

        .chatbot-floating-btn.active {
          animation: cbPulse 0.5s ease-out;
        }

        .chatbot-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          background: var(--danger-color);
          color: white;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 600;
        }

        /* Chat Window */
        .chatbot-window {
          position: fixed;
          bottom: 80px;
          right: 1rem;
          width: clamp(280px, 90vw, 420px);
          height: clamp(400px, 80vh, 600px);
          background: white;
          border-radius: 0.75rem;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: cbSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          z-index: 1000000;
        }

        /* Chat Header */
        .chatbot-header {
          background: linear-gradient(135deg, var(--primary-color) 0%, var(--secondary-color) 100%);
          color: white;
          padding: 1.5rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .chatbot-header-title {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .chatbot-header-title h3 {
          font-size: 1rem;
          font-weight: 600;
          margin: 0;
        }

        .chatbot-status {
          width: 8px;
          height: 8px;
          background: var(--success-color);
          border-radius: 50%;
          animation: cbPulseGreen 2s infinite;
        }

        .chatbot-close-btn {
          background: none;
          border: none;
          color: white;
          font-size: 1.5rem;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 0.5rem;
          transition: all 0.2s;
        }

        .chatbot-close-btn:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        /* Messages Container */
        .chatbot-messages {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          background: var(--neutral-50);
        }

        .chatbot-messages::-webkit-scrollbar {
          width: 6px;
        }

        .chatbot-messages::-webkit-scrollbar-track {
          background: transparent;
        }

        .chatbot-messages::-webkit-scrollbar-thumb {
          background: var(--neutral-300);
          border-radius: 9999px;
        }

        .chatbot-messages::-webkit-scrollbar-thumb:hover {
          background: var(--neutral-400);
        }

        /* Empty State */
        .chatbot-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          color: var(--neutral-500);
        }

        .chatbot-empty-state-icon {
          font-size: 2.5rem;
          margin-bottom: 1rem;
          opacity: 0.6;
        }

        .chatbot-empty-state p {
          font-size: 0.875rem;
          line-height: 1.5;
        }

        /* Message */
        .chatbot-message {
          display: flex;
          animation: cbFadeIn 0.3s ease-out;
        }

        .chatbot-message.user {
          justify-content: flex-end;
        }

        .chatbot-message.bot {
          justify-content: flex-start;
        }

        .chatbot-message-bubble {
          max-width: 85%;
          padding: 1rem 1.5rem;
          border-radius: 0.75rem;
          word-wrap: break-word;
          font-size: 0.875rem;
          line-height: 1.5;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
          animation: cbScaleIn 0.2s ease-out;
        }

        .chatbot-message.user .chatbot-message-bubble {
          background: linear-gradient(135deg, var(--primary-color) 0%, var(--secondary-color) 100%);
          color: white;
          border-bottom-right-radius: 0.375rem;
        }

        .chatbot-message.bot .chatbot-message-bubble {
          background: white;
          color: var(--neutral-900);
          border: 1px solid var(--neutral-200);
          border-bottom-left-radius: 0.375rem;
        }

        .chatbot-message-timestamp {
          font-size: 0.75rem;
          opacity: 0.7;
          margin-top: 0.25rem;
          text-align: inherit;
        }

        /* Typing Indicator */
        .chatbot-typing-indicator {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 1rem 1.5rem;
        }

        .chatbot-typing-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--primary-color);
          animation: cbTyping 1.4s infinite;
        }

        .chatbot-typing-dot:nth-child(2) {
          animation-delay: 0.2s;
        }

        .chatbot-typing-dot:nth-child(3) {
          animation-delay: 0.4s;
        }

        /* Input Box */
        .chatbot-input-box {
          padding: 1.5rem;
          background: white;
          border-top: 1px solid var(--neutral-200);
          display: flex;
          gap: 0.5rem;
        }

        .chatbot-input-wrapper {
          flex: 1;
          position: relative;
          display: flex;
          gap: 0.5rem;
        }

        .chatbot-input {
          flex: 1;
          padding: 1rem 1.5rem;
          border: 1px solid var(--neutral-200);
          border-radius: 0.75rem;
          font-family: inherit;
          font-size: 0.875rem;
          color: var(--neutral-900);
          background: var(--neutral-50);
          transition: all 0.2s;
          resize: none;
          max-height: 100px;
          min-height: 44px;
        }

        .chatbot-input:focus {
          outline: none;
          border-color: var(--primary-color);
          background: white;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .chatbot-input::placeholder {
          color: var(--neutral-400);
        }

        .chatbot-send-btn {
          padding: 1rem 1.5rem;
          background: linear-gradient(135deg, var(--primary-color) 0%, var(--secondary-color) 100%);
          color: white;
          border: none;
          border-radius: 0.75rem;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          min-width: 50px;
          height: 44px;
        }

        .chatbot-send-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .chatbot-send-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .chatbot-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Animations */
        @keyframes cbSlideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes cbFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes cbScaleIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes cbPulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }

        @keyframes cbPulseGreen {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes cbTyping {
          0%, 60%, 100% {
            opacity: 0.5;
            transform: translateY(0);
          }
          30% {
            opacity: 1;
            transform: translateY(-10px);
          }
        }

        /* Responsive */
        @media (max-width: 768px) {
          .chatbot-floating-btn {
            width: 56px;
            height: 56px;
            font-size: 1.25rem;
          }

          .chatbot-window {
            bottom: 70px;
            right: 0.5rem;
          }
        }

        @media (max-width: 480px) {
          .chatbot-floating-btn {
            width: 52px;
            height: 52px;
            font-size: 1.1rem;
          }

          .chatbot-window {
            bottom: 65px;
            right: 0;
            left: 0;
            width: 100vw;
            height: 65vh;
            border-radius: 0.75rem 0.75rem 0 0;
          }

          .chatbot-message-bubble {
            max-width: 95%;
            font-size: 0.8rem;
            padding: 0.5rem 1rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `;

      const styleEl = document.createElement("style");
      styleEl.id = styleId;
      styleEl.textContent = styles;
      document.head.appendChild(styleEl);
    },

    /**
     * Create the widget DOM structure
     */
    createWidget: function () {
      // Create wrapper
      this.container = document.createElement("div");
      this.container.className = "chatbot-widget-wrapper";

      // Create floating button
      const floatingBtn = document.createElement("button");
      floatingBtn.className = "chatbot-floating-btn";
      floatingBtn.innerHTML = '💬<span class="chatbot-badge" style="display: none;">0</span>';
      floatingBtn.addEventListener("click", () => this.toggleWindow());

      this.floatingBtn = floatingBtn;
      this.container.appendChild(floatingBtn);

      // Create chat window
      this.chatWindow = document.createElement("div");
      this.chatWindow.className = "chatbot-window";
      this.chatWindow.style.display = "none";
      this.chatWindow.innerHTML = `
        <div class="chatbot-header">
          <div class="chatbot-header-title">
            <span class="chatbot-status"></span>
            <h3>Support Assistant</h3>
          </div>
          <button class="chatbot-close-btn">✕</button>
        </div>
        <div class="chatbot-messages">
          <div class="chatbot-empty-state">
            <div class="chatbot-empty-state-icon">👋</div>
            <p>Start a conversation with our AI assistant</p>
          </div>
        </div>
        <div class="chatbot-input-box">
          <div class="chatbot-input-wrapper">
            <textarea class="chatbot-input" placeholder="Type your message..." rows="1"></textarea>
          </div>
          <button class="chatbot-send-btn">Send</button>
        </div>
      `;

      this.container.appendChild(this.chatWindow);
      document.body.appendChild(this.container);

      // Event listeners
      this.chatWindow.querySelector(".chatbot-close-btn").addEventListener("click", () => this.toggleWindow());
      this.chatWindow.querySelector(".chatbot-send-btn").addEventListener("click", () => this.sendMessage());

      const inputEl = this.chatWindow.querySelector(".chatbot-input");
      inputEl.addEventListener("keypress", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          this.sendMessage();
        }
      });
    },

    /**
     * Connect to socket.io server
     */
    connectSocket: function () {
      try {
        const scriptTag = document.querySelector('script[src*="socket.io-client"]');
        if (!scriptTag) {
          // Load socket.io-client
          const script = document.createElement("script");
          script.src = "https://cdn.socket.io/4.5.4/socket.io.min.js";
          script.onload = () => {
            this.initSocket();
          };
          document.head.appendChild(script);
        } else {
          this.initSocket();
        }
      } catch (error) {
        console.error("Failed to connect socket:", error);
      }
    },

    /**
     * Initialize socket connection
     */
    initSocket: function () {
      if (window.io) {
        this.socket = window.io(this.socketUrl, {
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5,
        });

        this.socket.on("bot_message", (msg) => {
          this.addMessage(msg, "bot");
          this.stopLoading();
        });

        this.socket.on("connect", () => {
          console.log("Connected to chatbot server");
        });

        this.socket.on("disconnect", () => {
          console.log("Disconnected from chatbot server");
        });

        // Process queued messages
        this.messageQueue.forEach((msg) => {
          this.socket.emit("user_message", msg);
        });
        this.messageQueue = [];
      }
    },

    /**
     * Toggle chat window
     */
    toggleWindow: function () {
      this.isOpen = !this.isOpen;
      this.chatWindow.style.display = this.isOpen ? "flex" : "none";

      if (this.isOpen) {
        this.floatingBtn.classList.add("active");
        this.chatWindow.querySelector(".chatbot-input").focus();
        const badge = this.floatingBtn.querySelector(".chatbot-badge");
        if (badge) badge.style.display = "none";
      } else {
        this.floatingBtn.classList.remove("active");
      }
    },

    /**
     * Send message
     */
    sendMessage: function () {
      const inputEl = this.chatWindow.querySelector(".chatbot-input");
      const text = inputEl.value.trim();

      if (!text) return;

      // Add user message
      this.addMessage(text, "user");
      inputEl.value = "";

      // Send to socket or queue
      if (this.socket && this.socket.connected) {
        this.socket.emit("user_message", text);
        this.startLoading();
      } else {
        this.messageQueue.push(text);
      }
    },

    /**
     * Add message to chat
     */
    addMessage: function (text, sender) {
      const messagesContainer = this.chatWindow.querySelector(".chatbot-messages");

      // Remove empty state if needed
      if (messagesContainer.querySelector(".chatbot-empty-state")) {
        messagesContainer.innerHTML = "";
      }

      // Create message element
      const msgEl = document.createElement("div");
      msgEl.className = `chatbot-message ${sender}`;

      const bubbleEl = document.createElement("div");
      bubbleEl.className = "chatbot-message-bubble";
      bubbleEl.textContent = text;

      const timeEl = document.createElement("div");
      timeEl.className = "chatbot-message-timestamp";
      timeEl.textContent = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      msgEl.appendChild(bubbleEl);
      msgEl.appendChild(timeEl);
      messagesContainer.appendChild(msgEl);

      // Scroll to bottom
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    },

    /**
     * Start loading indicator
     */
    startLoading: function () {
      const messagesContainer = this.chatWindow.querySelector(".chatbot-messages");
      const loadingEl = document.createElement("div");
      loadingEl.className = "chatbot-message bot";
      loadingEl.innerHTML = `
        <div class="chatbot-typing-indicator">
          <span class="chatbot-typing-dot"></span>
          <span class="chatbot-typing-dot"></span>
          <span class="chatbot-typing-dot"></span>
        </div>
      `;
      loadingEl.id = "loading-indicator";
      messagesContainer.appendChild(loadingEl);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    },

    /**
     * Stop loading indicator
     */
    stopLoading: function () {
      const loadingEl = this.chatWindow.querySelector("#loading-indicator");
      if (loadingEl) {
        loadingEl.remove();
      }
    },
  };

  // Export to window
  window.ChatbotWidget = ChatbotWidget;

  // Auto-initialize if data attribute is present
  if (document.currentScript?.dataset.init === "true") {
    document.addEventListener("DOMContentLoaded", () => {
      ChatbotWidget.init();
    });
  }
})(window);
