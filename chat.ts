import Anthropic from "@anthropic-ai/sdk";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { weatherTool, getWeather } from "./weather.ts";
import { BlockType, StopReason } from "./types.ts";
import { handleStop, rejectToolCalls } from "./stopHandling.ts";

const MAX_STEPS = 10;
const MAX_TOKENS = 2000;

const client = new Anthropic();
const readLine = readline.createInterface({ input, output });

const messages: Anthropic.MessageParam[] = [];

const ask = async (): Promise<Anthropic.Message> => {
  const stream = client.messages
    .stream({
      model: "claude-haiku-5-5",
      max_tokens: MAX_TOKENS,
      system: "You are efficient with words.",
      tools: [weatherTool],
      messages,
    })
    .on("text", (text) => process.stdout.write(text));

  const response = await stream.finalMessage();

  const { input_tokens, output_tokens } = response.usage;
  console.log(
    `\n[tokens — in: ${input_tokens}, out: ${output_tokens} | stop_reason: ${response.stop_reason}]\n`,
  );

  return response;
};

console.log('Chat started. Type "exit" to quit.\n');

for await (const line of readLine) {
  const userText = line.trim();
  if (userText.toLowerCase() === "exit") break;

  messages.push({ role: "user", content: userText });

  let response = await ask();
  let steps = 0;

  messages.push({ role: "assistant", content: response.content });

  while (response.stop_reason === StopReason.ToolUse) {
    steps++;

    if (steps > MAX_STEPS) {
      console.log("Stopped: step limit reached.");
      rejectToolCalls(messages, response, "step limit reached.");
      break;
    }

    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== BlockType.ToolUse) continue;

      try {
        const { city } = block.input as { city: string };
        const result = getWeather(city);
        console.log(`  → get_weather("${city}") ← ${result}`);
        toolResults.push({ type: BlockType.ToolResult, tool_use_id: block.id, content: result });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.log(`  → ${block.name} failed: ${message}`);

        toolResults.push({
          type: BlockType.ToolResult,
          tool_use_id: block.id,
          content: message,
          is_error: true,
        });
      }
    }

    messages.push({ role: "user", content: toolResults });

    response = await ask();

    messages.push({ role: "assistant", content: response.content });
  }

  handleStop(messages, response);
}

readLine.close();
