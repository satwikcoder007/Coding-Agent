import {ToolRegistry} from "./toolRegistry.js";
import { createWorkspaceSummaryTool } from "./workspace/getWorkspaceSummery.js";
import {createListFilesTool} from "./workspace/listFiles.js";
import { createReadFileTool } from "./workspace/readFile.js";

export const registerTools = (workspace, workspaceAnalyzer) => {
    const toolRegistry = new ToolRegistry();
    toolRegistry.register(createWorkspaceSummaryTool(workspace, workspaceAnalyzer));
    toolRegistry.register(createListFilesTool(workspace));
    toolRegistry.register(createReadFileTool(workspace));
    return toolRegistry;
}