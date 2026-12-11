import fs from "node:fs/promises";
import path from "node:path";
import { shouldIgnore } from "./ignore.js";

function isWithinWorkspace(rootPath, targetPath) {
    const relative = path.relative(rootPath, targetPath);

    return (
        relative !== ".." &&
        !relative.startsWith(`..${path.sep}`) &&
        !path.isAbsolute(relative)
    );
}

export async function validatePath(workspace, targetPath) {

    // 1. Validate input
    if (
        typeof targetPath !== "string" ||
        !targetPath.trim() ||
        targetPath.includes("\0")
    ) {
        throw new Error("Invalid path.");
    }

    // 2. Reject absolute and drive-relative paths
    if (
        path.isAbsolute(targetPath) ||
        path.win32.isAbsolute(targetPath) ||
        /^[a-zA-Z]:/.test(targetPath)
    ) {
        throw new Error("Only workspace-relative paths are allowed.");
    }

    const segments = targetPath.split(/[\\/]+/);

    // 3. Reject directory traversal
    if (segments.includes("..")) {
        throw new Error("Directory traversal is not allowed.");
    }

    const rootPath = workspace.getRootPath();

    const resolvedPath = path.resolve(rootPath, targetPath);

    // 4. Validate workspace containment
    if (!isWithinWorkspace(rootPath, resolvedPath)) {
        throw new Error("Access outside workspace is denied.");
    }

    // 5. Validate each path component
    const relativePath = path.relative(rootPath, resolvedPath);

    const components = relativePath
        ? relativePath.split(path.sep)
        : [];

    let currentPath = rootPath;

    for (const component of components) {

        currentPath = path.join(currentPath, component);

        const stats = await fs.lstat(currentPath);

        if (stats.isSymbolicLink()) {
            throw new Error("Symbolic links are not allowed.");
        }

        const entry = {
            name: component,
            isDirectory: () => stats.isDirectory(),
            isSymbolicLink: () => stats.isSymbolicLink()
        };

        if (shouldIgnore(entry)) {
            throw new Error(`Access denied: ${component}`);
        }
    }

    // 6. Verify the actual filesystem path
    const realPath = await fs.realpath(resolvedPath);

    if (!isWithinWorkspace(rootPath, realPath)) {
        throw new Error("Access outside workspace is denied.");
    }

    // 7. Return validated path information
    const stats = await fs.stat(realPath);

    if (!stats.isFile() && !stats.isDirectory()) {
        throw new Error("Unsupported filesystem entry.");
    }

    return {
        absolutePath: realPath,
        relativePath: path.relative(rootPath, realPath)
            .split(path.sep)
            .join("/") || ".",
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory(),
        size: stats.size
    };
}