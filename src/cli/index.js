import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Session } from "../session/session.js";
import { GeminiAIProvider } from "../llm/geminiProvider.js";
import {
  showBanner,
  renderResponse,
  renderError,
  createSpinner,
  getPrompt,
} from "../ui/terminalUI.js";
import chalk from "chalk";
async function main() {
  const terminal = readline.createInterface({
    input: stdin,
    output: stdout,
  });
  const session = new Session(process.cwd());
  const llm = new GeminiAIProvider();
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

        for await (const chunk of llm.streamResponse(messages)) {

            if (firstChunk) {
                spinner.stop();
                process.stdout.write("\n");
                firstChunk = false;
            }

            process.stdout.write(chunk);
            response += chunk;
        }
        spinner.stop();
        process.stdout.write("\n");
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        spinner.succeed(`Completed in ${elapsed}s`);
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
