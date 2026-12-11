import { GoogleGenAI } from "@google/genai";
import { config } from "../config/config.js";
export class GeminiAIProvider {
  constructor() {
    this.client = new GoogleGenAI({
      apiKey: config.apiKey,
    });
  }

  async generateResponse(messages, systemPrompt,generationOptions = {}) {
    const contents = messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",

      parts: [{ text: message.content }],
    }));

    const response = await this.client.models.generateContent({
      model: config.model,
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        ...config.generationConfig,
        ...generationOptions,
      },
    });

    return {
      text: response.text || "",
      usage: response.usageMetadata || null,
    };
  }
  async *streamWithTools(contents, toolDefinitions,systemPrompt) {
    const stream = await this.client.models.generateContentStream({
      model: config.model,

      contents,

      config: {
        ...config.generationConfig,

        systemInstruction: systemPrompt,

        tools: [
          {
            functionDeclarations: toolDefinitions,
          },
        ],

        toolConfig: {
          functionCallingConfig: {
            mode: "AUTO",
          },
        },
      },
    });

    for await (const chunk of stream) {
      const candidate = chunk.candidates?.[0];
      const parts = candidate?.content?.parts || [];

      const text = parts
        .filter((part) => !part.thought && typeof part.text === "string")
        .map((part) => part.text)
        .join("");

      yield {
        text,
        functionCalls: chunk.functionCalls || [],
        content: candidate?.content,
        usage: chunk.usageMetadata || null,
        finishReason: candidate?.finishReason,
      };
    }
  }
}
