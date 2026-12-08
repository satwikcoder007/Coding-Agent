import fs from "node:fs/promises";
import path from "node:path";
import { shouldIgnore } from "./ignore.js";

export async function scanDirectory(rootPath, maxDepth = 6) {
  const files = [];
  const directories = [];
  const skipped = [];

  const MAX_ENTRIES = 10000;
  let scannedEntries = 0;
  let truncated = false;

  async function traverse(currentPath, depth) {
    //so this is recusive function that will traverse the directory tree starting from the rootPath.
    // It will keep track of the current depth and will stop traversing if the depth exceeds maxDepth.
    // It will also keep track of the number of scanned entries and will stop if it exceeds MAX_ENTRIES.
    // It will ignore certain files and directories based on the shouldIgnore function.
    if (depth > maxDepth) {
      truncated = true;
      return;
    }

    let entries;

    try {
      entries = await fs.readdir(currentPath, {
        withFileTypes: true,
      });
    } catch (error) {
      skipped.push({
        path: path.relative(rootPath, currentPath),
        reason: error.code || error.message,
      });
      return;
    }

    for (const entry of entries) {
      if (scannedEntries >= MAX_ENTRIES) {
        truncated = true;
        return;
      }

      scannedEntries++;

      if (shouldIgnore(entry)) {
        skipped.push({
          path: path.relative(rootPath, currentPath),
          reason: `Ignored: ${entry.name}`,
        });
        continue;
      }

      const fullPath = path.join(currentPath, entry.name);

      const relativePath = path
        .relative(rootPath, fullPath)
        .split(path.sep)
        .join("/");

      if (entry.isDirectory()) {
        directories.push(relativePath); //is the entry is a directory then call the functioon recursively with increased depth.

        await traverse(fullPath, depth + 1);
      } else if (entry.isFile()) {
        files.push(relativePath);
      }
    }
  }

  await traverse(rootPath, 0);
  await new Promise(resolve => setTimeout(resolve, 2000));
  return {
    files: files.sort(),
    directories: directories.sort(),
    skipped,
    truncated
  };
}
