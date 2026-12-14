
import fs from "node:fs/promises";
import { TextDecoder } from "node:util";
import { validatePath } from "../../workspace/pathValidator.js";

const MAX_FILE_SIZE = 1024 * 1024 *10; // 10 MB
const MAX_LINES = 500;
const MAX_OUTPUT_CHARS = 20000;

export function createReadFileTool(workspace) {
    return {
        name: "read_file",

        description: `
            Read the contents of a text file in the workspace.

            Use this tool to understand source code, configuration,
            implementation details, and file contents.

            Supports optional line ranges using 1-based,
            inclusive line numbers.

            Returns source code with line numbers and metadata.

            Large outputs may be truncated. Use nextStartLine
            to continue reading when available.

            Binary files, restricted files, and files outside
            the workspace cannot be accessed.

            Always reads the current file from the filesystem.
        `,

        parameters: {
            type: "object",
            properties: {
                filePath: {
                    type: "string",
                    description: "Workspace-relative file path."
                },

                startLine: {
                    type: "integer",
                    description: "Starting line number. Defaults to 1."
                },

                endLine: {
                    type: "integer",
                    description: "Ending line number, inclusive."
                }
            },
            required: ["filePath"]
        },

        execute: async (args, onProgress = () => {}) => {
            const {
                filePath,
                startLine = 1,
                endLine
            } = args;

            // 1. Validate arguments
            if (typeof filePath !== "string" || !filePath.trim()) {
                throw new Error("A valid file path is required.");
            }

            if (!Number.isSafeInteger(startLine) || startLine < 1) {
                throw new Error(
                    "startLine must be a positive integer."
                );
            }

            if (
                endLine !== undefined &&
                (
                    !Number.isSafeInteger(endLine) ||
                    endLine < startLine
                )
            ) {
                throw new Error(
                    "endLine must be an integer greater than or equal to startLine."
                );
            }

            // 2. Validate workspace path
            const validated = await validatePath(
                workspace,
                filePath
            );

            if (!validated.isFile) {
                throw new Error(
                    "The specified path is not a file."
                );
            }

            if (validated.size > MAX_FILE_SIZE) {
                throw new Error(
                    `File exceeds the maximum supported size of ${MAX_FILE_SIZE} bytes.`
                );
            }

            onProgress(`Reading ${validated.relativePath}...`);
            await new Promise(resolve => setTimeout(resolve, 1000));
            // 4. Read file with a bounded buffer
            const buffer = await readBoundedFile(
                validated.absolutePath
            );

            // 5. Validate and decode text
            const text = decodeText(buffer);

            // 6. Split into lines
            const lines = text.length === 0
                ? []
                : text.split(/\r\n|\n|\r/);

            // Do not count a trailing newline as an extra line.
            if (lines.length > 0 && lines.at(-1) === "") {
                lines.pop();
            }

            const totalLines = lines.length;

            // Handle empty files
            if (totalLines === 0) {
                return {
                    success: true,
                    filePath: validated.relativePath,
                    sizeBytes: buffer.length,
                    totalLines: 0,
                    startLine: null,
                    endLine: null,
                    returnedLines: 0,
                    truncated: false,
                    hasMore: false,
                    nextStartLine: null,
                    content: ""
                };
            }

            // 7. Validate requested range
            if (startLine > totalLines) {
                throw new Error(
                    `startLine exceeds the file's total lines (${totalLines}).`
                );
            }

            const requestedEndLine = Math.min(
                endLine ?? totalLines,
                totalLines
            );

            const effectiveEndLine = Math.min(
                requestedEndLine,
                startLine + MAX_LINES - 1
            );

            // 8. Format lines within output limits
            const output = [];
            let outputLength = 0;
            let lastReturnedLine = startLine - 1;

            for (
                let lineNumber = startLine;
                lineNumber <= effectiveEndLine;
                lineNumber++
            ) {
                const formattedLine =
                    `${lineNumber} | ${lines[lineNumber - 1]}`;

                const requiredLength =
                    formattedLine.length +
                    (output.length > 0 ? 1 : 0);

                if (
                    outputLength + requiredLength >
                    MAX_OUTPUT_CHARS
                ) {
                    break;
                }

                output.push(formattedLine);
                outputLength += requiredLength;
                lastReturnedLine = lineNumber;
            }

            // Prevent pagination from getting stuck on huge lines.
            if (output.length === 0) {
                throw new Error(
                    `Line ${startLine} exceeds the maximum output character limit.`
                );
            }

            // 9. Return structured tool result
            return {
                success: true,
                filePath: validated.relativePath,
                sizeBytes: buffer.length,
                totalLines,
                startLine,
                endLine: lastReturnedLine,
                returnedLines: output.length,

                truncated:
                    lastReturnedLine < requestedEndLine,

                hasMore:
                    lastReturnedLine < totalLines,

                nextStartLine:
                    lastReturnedLine < totalLines
                        ? lastReturnedLine + 1
                        : null,

                content: output.join("\n")
            };
        }
    };
}

async function readBoundedFile(absolutePath) {
    const handle = await fs.open(absolutePath, "r");

    try {
        const stats = await handle.stat();

        if (!stats.isFile()) {
            throw new Error("Unsupported filesystem entry.");
        }

        if (stats.size > MAX_FILE_SIZE) {
            throw new Error("File exceeds the maximum supported size.");
        }

        const buffer = Buffer.alloc(MAX_FILE_SIZE + 1);
        let totalBytesRead = 0;

        while (totalBytesRead < buffer.length) {
            const { bytesRead } = await handle.read(
                buffer,
                totalBytesRead,
                buffer.length - totalBytesRead,
                totalBytesRead
            );

            if (bytesRead === 0) {
                break;
            }

            totalBytesRead += bytesRead;
        }

        if (totalBytesRead > MAX_FILE_SIZE) {
            throw new Error("File exceeds the maximum supported size.");
        }

        return buffer.subarray(0, totalBytesRead);
    } finally {
        await handle.close();
    }
}

function decodeText(buffer) {
    if (buffer.includes(0)) {
        throw new Error(
            "Binary files or unsupported text encodings cannot be read."
        );
    }

    try {
        return new TextDecoder("utf-8", {
            fatal: true
        }).decode(buffer);
    } catch {
        throw new Error(
            "File contains invalid or unsupported UTF-8 content."
        );
    }
}
