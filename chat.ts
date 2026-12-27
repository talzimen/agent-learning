import Anthropic from "@anthropic-ai/sdk";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { BlockType, StopReason } from "./types.ts";
import { handleStop, rejectToolCalls } from "./stopHandling.ts";
import { runTool, tools } from "./tools/tools.ts";

const MAX_STEPS = 10;
const MAX_TOKENS = 2000;

const client = new Anthropic();
const readLine = readline.createInterface({ input, output });

const messages: Anthropic.MessageParam[] = [];

const ask = async (allowTools = true): Promise<Anthropic.Message> => {
  const stream = client.messages.stream({
    model: "claude-haiku-5-5",
    max_tokens: MAX_TOKENS,
    system:
      "If a request is unclear, ask one short question before using any tools. " +
      "You are efficient with words",
    tools: tools,
    tool_choice: { type: allowTools ? "auto" : "none" },
    messages,
  });

  stream.on("text", (text) => process.stdout.write(text));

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

  const historyLength = messages.length;

  try {
    messages.push({ role: "user", content: userText });

    let response = await ask();
    let steps = 0;

    messages.push({ role: "assistant", content: response.content });

    while (response.stop_reason === StopReason.ToolUse) {
      steps++;

      if (steps + 1 > MAX_STEPS) {
        console.log("Stopped: step limit reached.");
        rejectToolCalls(
          messages,
          response,
          "step limit reached, no more tool calls for this question. " +
            "Tell the user what you found so far and what is missing.",
        );

        response = await ask(false);
        messages.push({ role: "assistant", content: response.content });
        break;
      }

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type !== BlockType.ToolUse) continue;

        try {
          const result = runTool(block.name, block.input);
          console.log(
            `  → ${block.name}(${JSON.stringify(block.input)}) ← ${result.slice(0, 100)}`,
          );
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
  } catch (error) {
    messages.length = historyLength; // forget the failed question
    const message = error instanceof Error ? error.message : String(error);
    console.log(`\nSomething went wrong: ${message}\nPlease try again.\n`);
  }
}

readLine.close();
