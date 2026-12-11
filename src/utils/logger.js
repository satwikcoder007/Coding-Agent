import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const LOG_DIR = path.resolve(__dirname, "../../logs");
const LOG_FILE = path.join(LOG_DIR, "agent.log");

function writeLog(level, event, data = {}) {
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });

        const entry = {
            timestamp: new Date().toISOString(),
            level,
            event,
            ...data
        };

        fs.appendFileSync(
            LOG_FILE,
            JSON.stringify(entry) + "\n",
            "utf-8"
        );
    } catch {
        // Logging failures should not interrupt agent execution.
    }
}

export const logger = {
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