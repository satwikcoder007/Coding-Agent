export const COMMANDS = {
    "/help": "Display all available commands",
    "/history": "Display conversation history",
    "/clear": "Clear conversation history",
    "/usage": "Display session token usage",
    "/workspace": "Display workspace information",
    "/scan": "Scan and display workspace structure",
    "/analyze": "Analyze the workspace using AI",
    "/exit": "Exit the coding agent",
    "/test":"This is a temporary command for testing various functionality"
};

export function completer(line) {
    const commands = Object.keys(COMMANDS);

    const matches = commands.filter(command =>
        command.startsWith(line)
    );

    return [matches, line];
}