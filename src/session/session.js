import { randomUUID } from "node:crypto";

export class Session {
  constructor(workspaceRoot) {
    this.id = randomUUID();
    this.workspaceRoot = workspaceRoot;
    this.createdAt = new Date();
    this.messages = [];
    this.usage = {
      apiRequests: 0,
      inputTokens: 0,
      outputTokens: 0,
      thinkingTokens: 0,
      totalTokens: 0,
    };
  }

  addMessage(role, content) {
    this.messages.push({
      role,
      content,
    });
  }

  getMessages() {
    return [...this.messages];
  }

  clear() {
    this.messages = [];
  }
  addUsage(usage) {
    this.usage.apiRequests += 1;

    if (!usage) return;

    this.usage.inputTokens += usage.promptTokenCount ?? 0;
    this.usage.outputTokens += usage.candidatesTokenCount ?? 0;
    this.usage.thinkingTokens += usage.thoughtsTokenCount ?? 0;
    this.usage.totalTokens += usage.totalTokenCount ?? 0;
  }

  getUsage() {
    return { ...this.usage };
  }
}
