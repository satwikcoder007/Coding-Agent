export function createWorkspaceSummaryTool(workspace, workspaceAnalyzer) {
  return {
    name: "get_workspace_summary",

    description: `
Retrieve an up-to-date summary of the current software workspace.

Use this tool when the user asks about their project's
purpose, technology stack, modules or overall structure.

Automatically refreshes workspace analysis when necessary.

Do not use this tool for general programming questions
that do not depend on the current workspace.
        `.trim(),

    parameters: {
      type: "object",
      properties: {},
    },

    execute: async (args, onProgress) => {
      onProgress("Scanning workspace...");
      
      await workspace.scan();

      let fromCache = true;
      let usage = null;
      onProgress("Analyzing workspace...");
      await new Promise(resolve => setTimeout(resolve, 1000));
      if (!workspace.getAnalysis()) {
        const result = await workspaceAnalyzer.analyze(workspace);

        workspace.setAnalysis(result.analysis);
        usage = result.usage;
        fromCache = false;
        onProgress("Workspace analysis completed.");
      } else {
        onProgress("Using cached workspace analysis.");
      }

      return {
        success: true,
        projectName: workspace.name,
        analyzedAt: workspace.lastAnalysisAt,
        fromCache,
        summary: workspace.getAnalysis(),
        usage,
      };
    },
  };
}
