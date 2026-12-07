import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Session } from "../session/session.js";
import { GeminiAIProvider } from "../llm/geminiProvider.js";
import { Workspace } from "../workspace/workspace.js";
import { WorkspaceAnalyzer } from "../workspace/workspaceAnalyzer.js";
import { completer } from "./commands.js";
import { registerTools } from "../tools/registerTools.js";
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
  const llm = new GeminiAIProvider();
  const workspaceAnalyzer = new WorkspaceAnalyzer(llm,session);
  const toolRegistry = registerTools(workspace, workspaceAnalyzer);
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
          renderWorkspaceTree(structure, workspace.name);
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
          const result = await toolRegistry.execute("get_workspace_summary", {}, (message) => {
            spinner.text = message;
          });
          spinner.succeed(result.fromCache ? "Using cached workspace analysis." : "Workspace analysis completed.");
          renderWorkspaceAnalysis(result.summary);
          if (result.fromCache) {
            console.log(chalk.gray("last analyzed at: " + result.analyzedAt));
          }
          else{
            renderUsage(result.usage);
          }
        }
        catch (error) {
          spinner.stop();
          renderError(error.message);
        }
        continue;  
      }
      if(prompt.trim() === "/help"){
        renderHelp();
        continue;
      }
      if (prompt.trim().startsWith("/")) {
        renderError(`Unknown command: ${prompt.trim()}`);
        continue;
      }
      const spinner = createSpinner();
      const startTime = Date.now();
      try {
        spinner.start();
        const messages = [
          ...session.getMessages(),
          { role: "user", content: prompt },
        ];
        let response = "";
        let firstChunk = true;
        let usage = null;
        const markdownStream = createMarkdownStream();

        for await (const chunk of llm.streamResponse(messages)) {
          if (chunk.usage) {
            usage = chunk.usage;
          }
          if (chunk.text) {
            if (firstChunk) {
              spinner.stop();
              process.stdout.write("\n");
              firstChunk = false;
            }
            markdownStream.write(chunk.text);
            response += chunk.text;
          }
        }
        markdownStream.flush();
        spinner.stop();
        process.stdout.write("\n");
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        spinner.succeed(`Completed in ${elapsed}s`);
        session.addUsage(usage);
        renderUsage(usage);
        session.addMessage("user", prompt);
        session.addMessage("assistant", response);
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
