// Why Claude stopped replying (response.stop_reason).
export enum StopReason {
  EndTurn = "end_turn",
  ToolUse = "tool_use",
  MaxTokens = "max_tokens",
}

// The kinds of content block inside a message (block.type).
export enum BlockType {
  Text = "text",
  ToolUse = "tool_use",
  ToolResult = "tool_result",
}
