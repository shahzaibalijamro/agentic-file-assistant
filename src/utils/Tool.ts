/**
 * Represents a tool that an AI agent can use.
 *
 * Tools are defined using JSON Schema for their parameters, which allows
 * the LLM to understand what arguments are expected and generate valid calls.
 *
 * @example
 * ```typescript
 * // Create a tool manually
 * const readFileTool = new Tool(
 *   "readFile",
 *   "Reads the contents of a file",
 *   {
 *     type: "object",
 *     properties: {
 *       path: { type: "string", description: "Path to the file" }
 *     },
 *     required: ["path"]
 *   }
 * );
 *
 * // Or use factory methods
 * const listTool = Tool.listFiles();
 * const readTool = Tool.readFile();
 * const terminateTool = Tool.terminate();
 * ```
 */

/** JSON Schema for tool parameters - compatible with OpenAI's FunctionParameters */
export interface ToolParameters {
    type: 'object';
    properties: Record<string, {
        type: string;
        description?: string;
        enum?: string[];
    }>;
    required?: string[];
    [key: string]: unknown;  // Index signature for OpenAI compatibility
}

export class Tool {
    /**
     * Creates a new Tool.
     * @param name - Unique identifier for the tool
     * @param description - Human-readable description (shown to LLM)
     * @param parameters - JSON Schema defining expected arguments
     * @param terminal - If true, calling this tool ends the agent loop
     * @param tags - Tags for categorization and filtering
     */
    constructor(
        public readonly name: string,
        public readonly description: string,
        public readonly parameters: ToolParameters = { type: 'object', properties: {} },
        public readonly terminal: boolean = false,
        public readonly tags: string[] = []
    ) { }

    // ─────────────────────────────────────────────────────────────────────────────
    // Factory Methods - Common Tools
    // ─────────────────────────────────────────────────────────────────────────────

    /** Creates a tool for listing files in a directory */
    static listDirectory(description = "Lists all the entries in a directly, default path is set to root."): Tool {
        return new Tool("listDirectory", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "The path to the directory, should be relative to the root path."
                }
            },
            required: ["relativePath"]
        })
    }

    /** Reads the contents of a UTF-8 text file. */
    static readFile(
        description = "Reads the contents of a UTF-8 text file. Use this after locating the correct file with listDirectory or searchFiles."
    ): Tool {
        return new Tool("readFile", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Relative path of the file to read."
                }
            },
            required: ["relativePath"]
        });
    }

    /** Writes content to an existing file. */
    static writeFile(
        description = "Writes text to an existing file, replacing its current contents. Use this only when modifying an existing file."
    ): Tool {
        return new Tool("writeFile", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Relative path of the file to modify."
                },
                content: {
                    type: "string",
                    description: "The complete new contents of the file."
                }
            },
            required: ["relativePath", "content"]
        });
    }

    /** Creates a new file. */
    static createFile(
        description = "Creates a new file. If the file already exists, its contents will be overwritten."
    ): Tool {
        return new Tool("createFile", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Relative path where the file should be created."
                },
                content: {
                    type: "string",
                    description: "Initial contents of the file."
                }
            },
            required: ["relativePath"]
        });
    }

    /** Deletes a file or directory. */
    static deleteFileOrDirectory(
        description = "Deletes a file or an empty directory. Use with caution because this action cannot be undone."
    ): Tool {
        return new Tool("deleteFileOrDirectory", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Relative path of the file or directory to delete."
                }
            },
            required: ["relativePath"]
        });
    }

    /** Renames or moves a file. */
    static renameFile(
        description = "Renames or moves a file or directory by changing its relative path."
    ): Tool {
        return new Tool("renameFile", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Current relative path."
                },
                newPath: {
                    type: "string",
                    description: "New relative path after renaming or moving."
                }
            },
            required: ["relativePath", "newPath"]
        });
    }

    /** Recursively lists all files. */
    static listFilesRecursive(
        description = "Recursively lists every file under the project directory. Use this when searching the entire workspace."
    ): Tool {
        return new Tool("listFilesRecursive", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Starting directory relative to the project root. Leave empty to search the entire project."
                }
            }
        });
    }

    /** Searches the contents of all files. */
    static searchFiles(
        description = "Searches the contents of all project files for the given text and returns matching files. Use this to locate information when the exact file is unknown."
    ): Tool {
        return new Tool("searchFiles", description, {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Text to search for inside project files."
                }
            },
            required: ["query"]
        });
    }

    /** Retrieves file metadata. */
    static getFileInfo(
        description = "Retrieves metadata about a file or directory, including size, timestamps, and whether it is a file or directory."
    ): Tool {
        return new Tool("getFileInfo", description, {
            type: "object",
            properties: {
                relativePath: {
                    type: "string",
                    description: "Relative path of the file or directory."
                }
            },
            required: ["relativePath"]
        });
    }

    /** Creates a termination tool to end the agent loop */
    static terminate(description = 'Ends the conversation and provides final output to user'): Tool {
        return new Tool('terminate', description, {
            type: 'object',
            properties: {
                message: {
                    type: 'string',
                    description: 'Final message to display to the user',
                },
            },
            required: ['message'],
        });
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Serialization
    // ─────────────────────────────────────────────────────────────────────────────

    /** Converts to a plain object for JSON serialization */
    toJSON(): { name: string; description: string; parameters: ToolParameters } {
        return {
            name: this.name,
            description: this.description,
            parameters: this.parameters,
        };
    }

    /**
     * Creates a Tool from a JSON object.
     * Accepts both { name, ... } and { toolName, ... } formats.
     */
    static fromJSON(json: {
        name?: string;
        toolName?: string;
        description: string;
        parameters?: ToolParameters;
    }): Tool {
        const name = json.name ?? json.toolName;
        if (!name) {
            throw new Error('Tool JSON must have "name" or "toolName" field');
        }
        return new Tool(
            name,
            json.description,
            json.parameters ?? { type: 'object', properties: {} }
        );
    }

    /**
     * Creates a Tool from a JSON string.
     * @param jsonString - JSON string containing tool definition
     */
    static parse(jsonString: string): Tool {
        const json = JSON.parse(jsonString);
        return Tool.fromJSON(json);
    }

    /** String representation for debugging */
    toString(): string {
        return `Tool(${this.name}: ${this.description})`;
    }
}
