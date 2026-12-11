import { validatePath } from "../../workspace/pathValidator.js";
import { findNode } from "../../workspace/workspaceTree.js";

export function createListFilesTool(workspace) {
    return {
        name: "list_files",

        description: `List files and subdirectories directly inside a
        workspace directory. Use this tool to explore the project
        structure and discover relevant files. Use "." for the
        workspace root.`,

        parameters: {
            type: "object",
            properties: {
                directoryPath: {
                    type: "string",
                    description: "Workspace-relative directory path."
                }
            }
        },

        execute: async (args, onProgress = () => {}) => {

            const { directoryPath = "." } = args;

            // 1. Validate the requested directory
            const validated = await validatePath(
                workspace,
                directoryPath
            );

            if (!validated.isDirectory) {
                throw new Error("The specified path is not a directory.");
            }

            // 2. Scan if the workspace tree is unavailable
            if (!workspace.getTree()) {
                onProgress("Scanning workspace...");
                await workspace.scan();
            }

            // 3. Find the requested directory node
            const node = findNode(
                workspace.getTree(),
                validated.relativePath
            );

            if (!node.isDirectory) {
                throw new Error("The specified node is not a directory.");
            }

            // 4. Extract immediate children
            const files = [];
            const directories = [];

            for (const child of node.children.values()) {

                if (child.isDirectory) {
                    directories.push(child.name);
                } else {
                    files.push(child.name);
                }
            }

            // 5. Limit output size
            const MAX_ENTRIES = 1000;

            const limitedDirectories = directories.slice(0, MAX_ENTRIES);

            const limitedFiles = files.slice(
                0,
                MAX_ENTRIES - limitedDirectories.length
            );

            // 6. Return structured results
            const structure = workspace.getStructure();

            return {
                success: true,
                directoryPath: validated.relativePath,
                files: limitedFiles,
                directories: limitedDirectories,
                totalFiles: files.length,
                totalDirectories: directories.length,
                truncated: files.length + directories.length > MAX_ENTRIES,
                scanTruncated: structure.truncated,
                lastScannedAt: structure.lastScannedAt
            };
        }
    };
}