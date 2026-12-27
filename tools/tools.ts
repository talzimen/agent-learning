import type Anthropic from "@anthropic-ai/sdk";
import { weatherTool, getWeather } from "./weatherTools.ts";
import { fileToolDefinitions, listFiles, readFile, searchText } from "./fileTools.ts";

export const tools: Anthropic.Tool[] = [weatherTool, ...fileToolDefinitions];

export const runTool = (name: string, input: unknown): string => {
  switch (name) {
    case "get_weather": {
      const { city } = input as { city: string };
      return getWeather(city);
    }
    case "list_files": {
      const { dir } = input as { dir: string };
      return listFiles(dir);
    }
    case "read_file": {
      const { path } = input as { path: string };
      return readFile(path);
    }
    case "search_text": {
      const { query } = input as { query: string };
      return searchText(query);
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
};
