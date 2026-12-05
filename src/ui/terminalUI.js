import chalk from "chalk";
import boxen from "boxen";
import ora from "ora";
import { marked, Marked } from "marked";
import { markedTerminal } from "marked-terminal";
import { config } from "../config/config.js";
import figlet from "figlet";

marked.use(
  markedTerminal({
    showSectionPrefix: false,
    reflowText: true,
    width: Math.min(process.stdout.columns || 80, 100),

    heading: chalk.cyan.bold,
    firstHeading: chalk.magenta.bold,
    strong: chalk.bold,
    em: chalk.italic,
    codespan: chalk.cyan,
    blockquote: chalk.gray.italic,
    hr: chalk.gray,
  }),
);
const codeParser = new Marked();

codeParser.use(markedTerminal());
marked.use({
  renderer: {
    code({ text, lang }) {
      const language = lang?.trim().split(/\s+/)[0] || "text";

      const highlighted = codeParser.parse(
        "```" + language + "\n" + text + "\n```",
      );

      return (
        boxen(highlighted.trimEnd(), {
          title: language,
          titleAlignment: "left",
          padding: 1,
          margin: { top: 0, bottom: 1 },
          borderStyle: "round",
          borderColor: "gray",
          backgroundColor: "#242424",
          width: Math.min(process.stdout.columns || 80, 100),
        }) + "\n"
      );
    },
  },
});
export function showBanner() {
  console.clear();

  console.log(
    chalk.magenta(
      figlet.textSync("Coding Agent", {
        font: "Small",
      }),
    ),
  );

  console.log(chalk.gray("v0.1.0 · AI Coding Assistant\n"));

  console.log(chalk.gray("─".repeat(60)));

  console.log(chalk.gray("model:     ") + config.model);

  console.log(chalk.gray("directory: ") + process.cwd());

  console.log(chalk.gray("─".repeat(60)));

  console.log(chalk.gray("\n/history · /clear · /exit · /workspace · /usage\n"));
}

export function renderResponse(response) {
  console.log("\n" + marked.parse(response));
}

export function renderError(message) {
  console.log(chalk.red(`\nError: ${message}`));
}

export function createSpinner() {
  return ora({
    text: "Thinking...",
    color: "magenta",
  });
}

export function getPrompt() {
  return chalk.magenta.bold("\n❯ ");
}
export function createMarkdownStream() {
  let buffer = "";

  function renderBlock(block) {
    if (block.trim()) {
      process.stdout.write(marked.parse(block));
    }
  }

  return {
    write(chunk) {
      buffer += chunk;

      const blocks = buffer.split("\n\n");

      let consumed = 0;
      let pending = "";

      for (let i = 0; i < blocks.length - 1; i++) {
        pending += blocks[i] + "\n\n";

        const fences = pending.match(/^ {0,3}`{3,}/gm) || [];

        // Wait until the code block is closed
        if (fences.length % 2 !== 0) {
          continue;
        }

        renderBlock(pending);

        consumed += pending.length;
        pending = "";
      }

      buffer = buffer.slice(consumed);
    },

    flush() {
      renderBlock(buffer);
      buffer = "";
    },
  };
}
export function renderUsage(usage) {
    if (!usage) return;

    const input = usage.promptTokenCount ?? 0;
    const output = usage.candidatesTokenCount ?? 0;
    const thinking = usage.thoughtsTokenCount ?? 0;

    console.log(
        chalk.gray(
            `Tokens: ↑ ${input} input · ↓ ${output} output · ${thinking} thinking`
        )
    );
}
export function renderSessionUsage(usage) {
    console.log(
        chalk.magenta.bold("\nSession Token Usage\n")
    );

    console.log(chalk.gray("API Requests:    ") + usage.apiRequests);
    console.log(chalk.gray("Input Tokens:    ") + usage.inputTokens);
    console.log(chalk.gray("Output Tokens:   ") + usage.outputTokens);
    console.log(chalk.gray("Thinking Tokens: ") + usage.thinkingTokens);
    console.log(chalk.gray("─".repeat(35)));
    console.log(chalk.cyan("Total Tokens:    ") + usage.totalTokens);
}

export function renderWorkspaceInfo(info) {
    console.log(chalk.magenta.bold("\nWorkspace Information\n"));

    console.log(chalk.gray("Project:     ") + info.name);
    console.log(chalk.gray("Root Path:   ") + info.rootPath);
    console.log(
        chalk.gray("Initialized: ") +
        info.createdAt.toLocaleString()
    );
}