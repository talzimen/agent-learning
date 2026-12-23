import Anthropic from "@anthropic-ai/sdk";
import { BlockType, StopReason } from "./types.ts";

export const rejectToolCalls = (
  messages: Anthropic.MessageParam[],
  response: Anthropic.Message,
  reason: string,
): void => {
  const rejectedResults: Anthropic.ToolResultBlockParam[] = [];

  for (const block of response.content) {
    if (block.type !== BlockType.ToolUse) continue;

    rejectedResults.push({
      type: BlockType.ToolResult,
      tool_use_id: block.id,
      content: `Not run: ${reason}`,
      is_error: true,
    });
  }

  if (rejectedResults.length > 0) {
    messages.push({ role: "user", content: rejectedResults });
  }
};

export const handleStop = (
  messages: Anthropic.MessageParam[],
  response: Anthropic.Message,
): void => {
  switch (response.stop_reason) {
    case StopReason.EndTurn:
    case StopReason.ToolUse: 
      break;

    case StopReason.MaxTokens:
      console.log("Warning: the reply was cut off (token limit reached).");
      rejectToolCalls(messages, response, "the reply was cut off.");
      break;

    default:
      console.log(`Unexpected stop reason: ${response.stop_reason}`);
  }
};
