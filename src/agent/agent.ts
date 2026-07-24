// import readline from "node:readline/promises";
// import { stdin, stdout } from "node:process";
// import { LLM } from "../utils/LLM.js";
// import { Prompt } from "../utils/Prompt.js";
// import { Tool } from "../utils/Tool.js";
// import { Message } from "../utils/Message.js";
// import { Action } from "../utils/Action.js";
// const rl = readline.createInterface(stdin, stdout)

import { Action } from "../utils/Action.js";
import { ActionResult } from "../utils/ActionResult.js";
import { LLM } from "../utils/LLM.js";
import { Message } from "../utils/Message.js";
import { Prompt } from "../utils/Prompt.js";
import type { Tool } from "../utils/Tool.js";

// export async function agent(maxIterations = 10) {
//     const llm = new LLM();

//     const tools: Tool[] = [
//         new Tool(
//             "listDirectory",
//             "Lists all the entries inside of a directory, default path is the root one.",
//             {
//                 type: "object",
//                 properties: {
//                     relativePath: { type: "string", "description": "The path to the directory, path should be relative to root." }
//                 },
//                 required: ["relativePath"]
//             }
//         )
//     ];

//     const memory: Message[] = [
//         Message.system("You are a helpful AI Agent. Use tools when appropriate.")
//     ]

//     while (true) {
//         const input = await rl.question("Hello there, What would you like me to do today?: ");
//         if (input.toLowerCase() === "exit") break;
//         memory.push(Message.user(input));
//         const prompt = new Prompt(memory, tools);
//         const response = await llm.generate(prompt);
//         console.log(`llm's response : ${response}`);
//         const action = Action.fromJSON(JSON.parse(response));
//         console.log(action)
//     }
//     rl.close();
// }



type ToolFunction = (args: Record<string, unknown>) => unknown | Promise<unknown>

export class Agent {
    private readonly llm: LLM;
    private readonly tools: Tool[] = [];
    private readonly toolFunctions: Map<string, ToolFunction> = new Map();
    constructor(
        private readonly maxIterations: number = 10,
    ) {
        this.llm = new LLM()
    }

    registerTool(tool: Tool, fn: ToolFunction) {
        this.tools.push(tool);
        this.toolFunctions.set(tool.name, fn);
    }

    async run(chatHistory: Message[], userPrompt: string): Promise<Message[]> {
        const memory: Message[] = chatHistory;

        memory.push(Message.user(userPrompt))

        let iterations = 0;

        while (iterations < this.maxIterations) {
            const prompt = new Prompt(memory, this.tools);
            const response = await this.llm.generate(prompt);

            let action: Action;

            try {
                action = Action.fromJSON(JSON.parse(response))
            } catch (error) {
                console.log(response)
                break;
            }

            if (action.isTerminate()) {
                const message = action.getArg<string>("message") ?? "Done";
                console.log(`Terminated: ${message}`);
                memory.push(Message.assistant(response))
                break;
            }

            const result = await this.executeAction(action);
            console.log("Action Result", result);

            memory.push(Message.assistant(response))
            memory.push(Message.user(JSON.stringify(result)));

            iterations++
        }

        if (iterations >= this.maxIterations) {
            console.log('\n⚠️  Maximum iterations reached');
        }
        return memory;
    }

    async executeAction(action: Action) {
        const fn = this.toolFunctions.get(action.toolName);
        if (!fn) {
            return ActionResult.error(`Could not find this tool!: ${action.toolName}`)
        }
        console.log("Executing tool ", action.toolName, " with ", action.args, " arguments")
        const result = await fn(action.args);
        return ActionResult.success(result);
    }
}