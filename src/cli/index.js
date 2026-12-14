import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Session } from "../session/session.js";
import { GeminiAIProvider } from "../llm/geminiProvider.js";
import { Workspace } from "../workspace/workspace.js";
import { WorkspaceAnalyzer } from "../workspace/workspaceAnalyzer.js";
import { completer } from "./commands.js";
import { registerTools } from "../tools/registerTools.js";
import { Agent } from "../agent/agent.js";
import { validatePath } from "../workspace/pathValidator.js";
import { logger } from "../utils/logger.js";
import {
  showBanner,
  renderResponse,
  renderError,
  createSpinner,
  getPrompt,
  createMarkdownStream,
  renderUsage,
  renderSessionUsage,
  renderWorkspaceInfo,
  renderWorkspaceTree,
  renderWorkspaceAnalysis,
  renderHelp,
} from "../ui/terminalUI.js";
import chalk from "chalk";
async function main() {
  console.clear();
  const terminal = readline.createInterface({
    input: stdin,
    output: stdout,
    completer: completer,
  });
  const workspace = new Workspace(process.cwd());
  const session = new Session(workspace.getRootPath());
  logger.initialize(session.id);
  logger.info("SESSION_STARTED", {
    sessionId: session.id,
    workspace: process.cwd(),
  });
  const llm = new GeminiAIProvider();
  const workspaceAnalyzer = new WorkspaceAnalyzer(llm, session);
  const toolRegistry = registerTools(workspace, workspaceAnalyzer);
  const agent = new Agent(llm, toolRegistry, session);
  try {
    showBanner();
    while (true) {
      const prompt = await terminal.question(getPrompt());

      if (prompt.trim() === "/exit") {
        break;
      }

      if (!prompt.trim()) {
        continue;
      }
      if (prompt.trim() === "/history") {
        console.log(chalk.magenta.bold("\nSession History"));
        console.log(chalk.gray(`Session ID: ${session.id}`));
        console.log(chalk.gray(`Messages: ${session.getMessages().length}\n`));

        console.dir(session.getMessages(), {
          depth: null,
          colors: true,
          maxStringLength: null,
        });

        continue;
      }

      if (prompt.trim() === "/clear") {
        session.clear();
        console.log(chalk.green("\n✓ Conversation history cleared."));
        continue;
      }
      if (prompt.trim() === "/usage") {
        renderSessionUsage(session.getUsage());
        continue;
      }
      if (prompt.trim() === "/workspace") {
        renderWorkspaceInfo(workspace.getInfo());
        continue;
      }
      if (prompt.trim() === "/scan") {
        const spinner = createSpinner();
        spinner.start("Scanning workspace...");

        try {
          const structure = await workspace.scan();

          spinner.succeed("Workspace scanned");
          renderWorkspaceTree(workspace.getTree(), structure, workspace.name);
        } catch (error) {
          spinner.stop();
          renderError(error.message);
        }

        continue;
      }
      if (prompt.trim() === "/analyze") {
        const spinner = createSpinner();
        try {
          spinner.start();
          const result = await toolRegistry.execute(
            "get_workspace_summary",
            {},
            (message) => {
              spinner.text = message;
            },
          );
          spinner.succeed(
            result.fromCache
              ? "Using cached workspace analysis."
              : "Workspace analysis completed.",
          );
          renderWorkspaceAnalysis(result.summary);
          if (result.fromCache) {
            console.log(chalk.gray("last analyzed at: " + result.analyzedAt));
          } else {
            renderUsage(result.usage);
          }
        } catch (error) {
          spinner.stop();
          renderError(error.message);
        }
        continue;
      }
      if (prompt.trim() === "/help") {
        renderHelp();
        continue;
      }
      if(prompt.trim() === "/test") {
        const spinner = createSpinner();
        try{
          const result = await toolRegistry.execute(
              "read_file",
              {
                  filePath: "src/session",
                  startLine: 1,
                  endLine: 20
              }
          );
          console.dir(result, {
              depth: null,
              colors: true
          });
          continue;
        }
        catch(err){
          renderError(err);
          continue;
        }
      }
      if (prompt.trim().startsWith("/")) {
        renderError(`Unknown command: ${prompt.trim()}`);
        continue;
      }
      const spinner = createSpinner();
      const startTime = Date.now();
      const markdownStream = createMarkdownStream();
      try {
        spinner.start("Thinking...");
        const messages = [
          ...session.getMessages(),
          { role: "user", content: prompt },
        ];

        const response = await agent.run(
          messages,

          // Progress callback
          (message) => {
            markdownStream.flush();

            if (!spinner.isSpinning) {
              spinner.start(message);
            } else {
              spinner.text = message;
            }
          },

          // Streaming text callback
          (text) => {
            if (spinner.isSpinning) {
              spinner.stop();
              process.stdout.write("\n");
            }

            markdownStream.write(text);
          },
        );
        markdownStream.flush();
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        spinner.succeed(`Completed in ${elapsed}s`);
        renderUsage(response.usage);
        session.addMessage("user", prompt);
        session.addMessage("assistant", response.text);
      } catch (error) {
        spinner.stop();
        console.error("API Error:", error.message);
      }
    }
  } finally {
    terminal.close();
  }
}

main();
