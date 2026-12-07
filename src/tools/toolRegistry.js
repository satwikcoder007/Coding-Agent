export class ToolRegistry {
    constructor() {
        this.tools = new Map();
    }
    // Tool definition structure:
    // {
    //     name: "",
    //     description: "",
    //     parameters: {},
    //     execute: async (args) => {}
    // }
    register(tool) {
        if (!tool.name || !tool.description || typeof tool.execute !== "function") {
            throw new Error("Invalid tool definition.");
        }

        if (this.tools.has(tool.name)) {
            throw new Error(
                `Tool already registered: ${tool.name}`
            );
        }

        this.tools.set(tool.name, tool);
    }

    getTool(name) {
        return this.tools.get(name);
    }

    hasTool(name) {
        return this.tools.has(name);
    }

    getDefinitions() {
        return Array.from(this.tools.values()).map(tool => ({
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters
        }));
    }

    async execute(name, args = {},onProgress = () => {}) {
        const tool = this.getTool(name);

        if (!tool) {
            throw new Error(`Unknown tool: ${name}`);
        }

        return await tool.execute(args,onProgress);
    }
}