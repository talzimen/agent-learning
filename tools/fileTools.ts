import type Anthropic from "@anthropic-ai/sdk";
import * as fs from "node:fs";
import * as path from "node:path";

const ROOT = process.cwd(); // the folder you start the chat from
const MAX_CHARS = 10_000;

// Names Claude should never see: secrets and huge folders.
const isBlocked = (name: string): boolean => {
  const lower = name.toLowerCase();
  return lower.startsWith(".env") || lower === "node_modules" || lower === ".git";
};

// The guardrail: return a full path, or throw if it isn't allowed.
const safePath = (requested: string): string => {
  const fullPath = path.resolve(ROOT, requested);
  const relative = path.relative(ROOT, fullPath);
  const parts = relative.split(path.sep);

  if (parts[0] === ".." || path.isAbsolute(relative)) {
    throw new Error(`Access denied, outside the project: ${requested}`);
  }
  if (parts.some(isBlocked)) throw new Error(`Access denied: ${requested}`);

  return fullPath;
};

export const listFiles = (dir: string): string => {
  const entries = fs.readdirSync(safePath(dir), { withFileTypes: true });
  const names = entries
    .filter((entry) => !isBlocked(entry.name))
    .map((entry) => (entry.isDirectory() ? `${entry.name}/` : entry.name));

  return names.join("\n") || "(empty folder)";
};

export const readFile = (file: string): string => {
  const text = fs.readFileSync(safePath(file), "utf8");
  if (text.length <= MAX_CHARS) return text;
  return `${text.slice(0, MAX_CHARS)}\n[cut off: file has ${text.length} characters]`;
};

export const searchText = (query: string): string => {
  const matches: string[] = [];

  const searchFolder = (folder: string): void => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      if (isBlocked(entry.name)) continue;
      const fullPath = path.join(folder, entry.name);

      if (entry.isDirectory())
        searchFolder(fullPath); // look inside it too
      else if (entry.isFile() && fs.readFileSync(fullPath, "utf8").includes(query)) {
        matches.push(path.relative(ROOT, fullPath));
      }
    }
  };

  searchFolder(ROOT);
  return matches.join("\n") || `No files contain "${query}"`;
};

export const fileToolDefinitions: Anthropic.Tool[] = [
  {
    name: "list_files",
    description:
      "List the files and folders in one project folder. Folders end with '/'. " +
      "Use this first to find out what the project contains.",
    input_schema: {
      type: "object",
      properties: {
        dir: {
          type: "string",
          description: "Folder path from the project root. Use '.' for the root.",
        },
      },
      required: ["dir"],
    },
  },
  {
    name: "read_file",
    description:
      "Read the text of one project file. Long files are cut off. " +
      "Use list_files or search_text first if you don't know the path.",
    input_schema: {
      type: "object",
      properties: {
        path: { type: "string", description: "File path from the project root, e.g. 'chat.ts'" },
      },
      required: ["path"],
    },
  },
  {
    name: "search_text",
    description:
      "Find which project files contain an exact piece of text (case-sensitive). " +
      "Returns file paths, not the matching lines.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "The text to look for" } },
      required: ["query"],
    },
  },
];
