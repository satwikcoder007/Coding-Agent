import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const LOG_DIR = path.resolve(__dirname, "../../logs");

let logFile = null;

function initialize(sessionId) {
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

        logFile = path.join(
            LOG_DIR,
            `session_${timestamp}_${sessionId}.log`
        );

        const header = [
            "=".repeat(80),
            "                         YUKTI AGENT SESSION LOG",
            "=".repeat(80),
            `Session ID : ${sessionId}`,
            `Started At : ${new Date().toISOString()}`,
            `Workspace  : ${process.cwd()}`,
            "=".repeat(80),
            ""
        ].join("\n");

        fs.writeFileSync(logFile, header + "\n", "utf-8");

    } catch {
        logFile = null;
    }
}

function formatLog(level, event, data) {
    const timestamp = new Date().toISOString();

    const header = `[${timestamp}] [${level.padEnd(5)}] ${event}`;

    const details = Object.entries(data)
        .map(([key, value]) => {
            const formattedValue =
                typeof value === "object" && value !== null
                    ? JSON.stringify(value, null, 2)
                        .replace(/\n/g, "\n    ")
                    : String(value);

            return `    ${key.padEnd(20)} : ${formattedValue}`;
        })
        .join("\n");

    return [
        header,
        details,
        "-".repeat(80),
        ""
    ].filter(Boolean).join("\n") + "\n\n";
}

function writeLog(level, event, data = {}) {
    try {
        if (!logFile) return;

        fs.appendFileSync(
            logFile,
            formatLog(level, event, data),
            "utf-8"
        );

    } catch {
        // Logging failures should not interrupt agent execution.
    }
}

export const logger = {
    initialize,

    getLogFile() {
        return logFile;
    },

    info(event, data) {
        writeLog("INFO", event, data);
    },

    debug(event, data) {
        writeLog("DEBUG", event, data);
    },

    warn(event, data) {
        writeLog("WARN", event, data);
    },

    error(event, data) {
        writeLog("ERROR", event, data);
    }
};