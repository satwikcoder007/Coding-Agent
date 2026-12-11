export function createWorkspaceSummaryTool(workspace, workspaceAnalyzer) {
  return {
    name: "get_workspace_summary",

    description: `
    Retrieve a high-level summary of the current workspace.

    Use for questions about the project's purpose,
    technology stack, architecture, and major components.

    The summary is inferred from file and directory names,
    not actual source code.

    Automatically scans the workspace and refreshes
    the cached analysis when necessary.

    Do not use for simple directory listings or questions
    requiring exact source code implementation.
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
      await new Promise((resolve) => setTimeout(resolve, 1000));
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
