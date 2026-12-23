import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const response = await client.messages.create({
  model: "claude-haiku-5-5",
  max_tokens: 200,
  messages: [{ role: "user", content: "Say hello in one sentence." }],
  system: "You are a patient teacher. Explain for a beginner.",
});

for (const block of response.content) {
  if (block.type === "text") console.log(block.text);
}
console.log(response.usage);
console.log("stop_reason:", response.stop_reason);
