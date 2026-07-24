import dotenv from "dotenv";
dotenv.config()
import { stdin, stdout } from "process";
import readline from "readline/promises";
import { Agent } from "./agent/agent.js"
import { Tool } from "./utils/Tool.js";
import { FileTools } from "./tools/tools.js";
import { Message } from "./utils/Message.js";

async function main() {
    const rl = readline.createInterface(stdin, stdout);
    const chatHistory: Message[] = [
        Message.system(
            `You are an AI agent that can perform tasks by using available tools.

If a user asks about files, documents, or content, first list the files before reading them.

When you are done, terminate the conversation by using the "terminate" tool.`
        )
    ];
    const agent = new Agent();
    agent.registerTool(
        Tool.listDirectory(),
        ({ relativePath }) =>
            FileTools.listDirectory(relativePath as string)
    );
    agent.registerTool(
        Tool.readFile(),
        ({ relativePath }) =>
            FileTools.readFile(relativePath as string)
    );
    agent.registerTool(
        Tool.writeFile(),
        ({ relativePath, content }) =>
            FileTools.writeFile(
                relativePath as string,
                content as string
            )
    );
    agent.registerTool(
        Tool.createFile(),
        ({ relativePath, content }) =>
            FileTools.createFile(
                relativePath as string,
                content as string | undefined
            )
    );
    agent.registerTool(
        Tool.deleteFileOrDirectory(),
        ({ relativePath }) =>
            FileTools.deleteFileOrDirectory(relativePath as string)
    );
    agent.registerTool(
        Tool.renameFile(),
        ({ relativePath, newPath }) =>
            FileTools.renameFile(
                relativePath as string,
                newPath as string
            )
    );
    agent.registerTool(
        Tool.searchFiles(),
        ({ query }) =>
            FileTools.searchFiles(query as string)
    );
    agent.registerTool(
        Tool.getFileInfo(),
        ({ relativePath }) =>
            FileTools.getFileInfo(relativePath as string)
    );
    agent.registerTool(
        Tool.listFilesRecursive(),
        () =>
            FileTools.listFilesRecursive()
    )
    agent.registerTool(Tool.terminate(), () => null);
    while (true) {
        const input = await rl.question("Hello there, What would you like me to do today? (Enter 'q' to exit!): ")
        if (input.toLowerCase() === "q") break;
        await agent.run(chatHistory, input);
    }
    rl.close()
}

main()