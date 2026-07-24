import { open, readdir, rename, rm, stat, writeFile as wf, } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ActionResult } from "../utils/ActionResult.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "../../");

type Entry = {
    name: string,
    path: string,
    type: "directory" | "file"
}

function safePathJoin(relativePath: string) {
    const fullPath = path.resolve(PROJECT_ROOT, relativePath);
    if (!fullPath.startsWith(PROJECT_ROOT + path.sep) && fullPath !== PROJECT_ROOT) {
        throw Error("Access outside of the project is prohibited!")
    }
    return fullPath;
}

const forbiddenDirectoriesOrFiles = ["node_modules", ".env"]

const checkIfNotForbidden = (fullPath: string) => {
    if (fullPath.endsWith(".env") || fullPath.endsWith("node_modules")) throw Error("Forbidden")
}




export const FileTools = {
    async listDirectory(relativePath = ""): Promise<Entry[]> {
        const absolutePath = safePathJoin(relativePath)
        const entries = await readdir(absolutePath, {
            withFileTypes: true
        });
        return entries.filter(entry => !forbiddenDirectoriesOrFiles.includes(entry.name)).map(entry => ({
            name: entry.name,
            path: path.join(relativePath, entry.name),
            type: entry.isDirectory() ? "directory" : "file"
        }
        ))
    },
    async readFile(relativePath: string) {
        try {
            const absolutePath = safePathJoin(relativePath)
            checkIfNotForbidden(absolutePath);
            const file = await open(absolutePath, "r");
            const content = await file.readFile({ encoding: "utf-8" });
            await file.close();
            return ActionResult.success(content);
        } catch (error) {
            return ActionResult.error(error instanceof Error ? error.message : "File Not Found!")
        }
    },
    async writeFile(relativePath: string, content: string) {
        try {
            const absolutePath = safePathJoin(relativePath)
            checkIfNotForbidden(absolutePath)
            const file = await open(absolutePath, "w");
            await file.writeFile(content, { encoding: "utf-8" })
            return ActionResult.success(content)

        } catch (error) {
            return ActionResult.error(error instanceof Error ? error.message : "File Not Found!")
        }
    },
    async createFile(relativePath: string, content?: string) {
        try {
            const absolutePath = safePathJoin(relativePath);
            checkIfNotForbidden(absolutePath)
            const file = await wf(absolutePath, content ?? "", { encoding: "utf-8" });
            return ActionResult.success("Success")

        } catch (error) {
            return ActionResult.error(error instanceof Error ? error.message : "Could not create File!")
        }
    },
    async deleteFileOrDirectory(relativePath: string) {
        try {
            const absolutePath = safePathJoin(relativePath);
            checkIfNotForbidden(absolutePath)
            const file = await rm(absolutePath);
            return ActionResult.success("Success")

        } catch (error) {
            return ActionResult.error(error instanceof Error ? error.message : "File Not Found!")
        }
    },
    async renameFile(relativePath: string, newPath: string) {
        try {
            const oldPath = safePathJoin(relativePath);
            checkIfNotForbidden(oldPath)
            const Path = safePathJoin(newPath);
            checkIfNotForbidden(newPath)

            const file = await rename(oldPath, Path);
            return ActionResult.success("Success")
        } catch (error) {
            return ActionResult.error(error instanceof Error ? error.message : "File Not Found!")
        }
    },
    async listFilesRecursive(relativePath = ""): Promise<Entry[]> {
        const results: Entry[] = [];
        const entries = await this.listDirectory(relativePath);

        for (const entry of entries) {
            if (entry.type === "file") {
                results.push(entry);
            } else if (entry.type === "directory" && entry.name !== "node_modules") {
                // Recurse into the subdirectory using its relative path
                const nestedFiles = await this.listFilesRecursive(entry.path);
                results.push(...nestedFiles);
            }
        }
        return results;
    },
    async searchFiles(query: string): Promise<Entry[]> {
        const relatedFiles: Entry[] = [];
        const newQuery = query.trim().toLowerCase();
        for (const file of await this.listFilesRecursive()) {
            const result = await this.readFile(file.path);
            if (result.success && result.value.toLowerCase().trim().includes(newQuery)) {
                relatedFiles.push(file)
            }
        }
        return relatedFiles;
    },
    async getFileInfo(relativePath: string) {
        try {
            const absolutePath = safePathJoin(relativePath);
            checkIfNotForbidden(absolutePath)
            const file = await stat(absolutePath);
            return ActionResult.success({
                size: file.size,
                created: file.birthtime,
                modified: file.mtime,
                accessed: file.atime,
                changed: file.ctime,
                isFile: file.isFile(),
                isDirectory: file.isDirectory(),
            })

        } catch (error) {
            return ActionResult.error(error instanceof Error ? error.message : "File Not Found!")
        }
    }
}