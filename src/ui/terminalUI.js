import chalk from "chalk";
import boxen from "boxen";
import ora from "ora";
import { marked } from "marked";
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

  console.log(chalk.gray("\n/history · /clear · /exit\n"));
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
