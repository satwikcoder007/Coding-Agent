import {ToolRegistry} from "./toolRegistry.js";
import { createWorkspaceSummaryTool } from "./workspace/getWorkspaceSummery.js";
import {createListFilesTool} from "./workspace/listFiles.js";

export const registerTools = (workspace, workspaceAnalyzer) => {
    const toolRegistry = new ToolRegistry();
    toolRegistry.register(createWorkspaceSummaryTool(workspace, workspaceAnalyzer));
    toolRegistry.register(createListFilesTool(workspace));
    return toolRegistry;
}