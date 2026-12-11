import { BASE_PROMPT } from "./basePrompt.js";
import { FORMATTING_PROMPT } from "./formattingPrompt.js";
import { TOOL_USAGE_PROMPT } from "./toolUsagePrompt.js";

export function buildSystemPrompt({
    toolDefinitions = [],
    additionalInstructions = []
} = {}) {

    const sections = [
        BASE_PROMPT,
        FORMATTING_PROMPT
    ];

    if (toolDefinitions.length > 0) {
        sections.push(TOOL_USAGE_PROMPT);
    }

    sections.push(...additionalInstructions);

    return sections
        .map(section => section.trim())
        .filter(Boolean)
        .join("\n\n");
}