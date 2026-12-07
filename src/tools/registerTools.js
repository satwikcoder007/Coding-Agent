import {ToolRegistry} from "./toolRegistry.js";
import { createWorkspaceSummaryTool } from "./workspace/getWorkspaceSummery.js";


export const registerTools = (workspace, workspaceAnalyzer) => {
    const toolRegistry = new ToolRegistry();
    toolRegistry.register(createWorkspaceSummaryTool(workspace, workspaceAnalyzer));
    return toolRegistry;
}