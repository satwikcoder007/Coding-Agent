import { randomUUID } from "node:crypto";

export class Session {
    constructor(workspaceRoot) {
        this.id = randomUUID();
        this.workspaceRoot = workspaceRoot;
        this.createdAt = new Date();
        this.messages = [];
    }

    addMessage(role, content) {
        this.messages.push({
            role,
            content
        });
    }

    getMessages() {
        return [...this.messages];
    }

    clear() {
        this.messages = [];
    }
}