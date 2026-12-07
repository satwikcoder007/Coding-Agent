import { WORKSPACE_PROMPT } from "../prompts/workspacePrompt.js";

export class WorkspaceAnalyzer {
    constructor(llm,session) {
        this.llm = llm;
        this.session = session;
    }

    async analyze(workspace) {
        const structure = workspace.getStructure();

        const MAX_FILES = 500;
        const MAX_DIRECTORIES = 200;

        const context = {
            projectName: workspace.name,

            totalFiles: structure.totalFiles,
            totalDirectories: structure.totalDirectories,

            files: structure.files.slice(0, MAX_FILES),

            directories: structure.directories.slice(
                0,
                MAX_DIRECTORIES
            ),

            truncated:
                structure.truncated ||
                structure.files.length > MAX_FILES ||
                structure.directories.length > MAX_DIRECTORIES
        };

        const messages = [
            {
                role: "user",
                content: JSON.stringify(context)
            }
        ];

        const response = await this.llm.generateResponse(
            messages,
            WORKSPACE_PROMPT,
            {
                maxOutputTokens: 5000
            }
        );
        this.session.addUsage(response.usage);
        if(!response.text?.trim()){
            throw new Error("Workspace analysis failed: Empty response from LLM.");
        }
        return { analysis: response.text.trim(), usage: response.usage };
    }
}