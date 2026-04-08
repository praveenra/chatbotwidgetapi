import { GoogleGenerativeAI } from "@google/generative-ai";

class GeminiService {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey);

    // ✅ Use gemini 1.5 pro model
    this.model = this.genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });
  }

  async generateResponse(prompt) {
    try {
      if (!this.model) {
        return this.getMockResponse(prompt);
      }
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();
      return text;

    } catch (error) {
      console.error("Gemini Error:", error);
      // Fallback to mock response if API fails
      return this.getMockResponse(prompt);
    }
  }

  getMockResponse(prompt) {
    if (prompt.toLowerCase().includes("price") || prompt.toLowerCase().includes("buy")) {
      return "I'd love to help! Our plans start at $29/month. Would you like to know more about pricing or schedule a demo?";
    }
    if (prompt.toLowerCase().includes("error") || prompt.toLowerCase().includes("problem")) {
      return "I'm sorry you're having an issue. Can you describe the problem in more detail? I'll do my best to help you solve it.";
    }
    return "Thank you for your message! I'm here to help. How can I assist you today?";
  }

  // Alias for consistency with agent calls
  async generateContent(prompt) {
    return this.generateResponse(prompt);
  }
}

export default GeminiService;