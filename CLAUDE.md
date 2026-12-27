# AI agents learning project
I'm learning to build AI agents in TypeScript with the Claude API
(Haiku: `claude-haiku-5-5`). Goal: deep understanding + a portfolio project.

## Plan
- Week 1: API basics, tool use, hand-written agent loop, failure testing,
  token saving, codebase-Q&A CLI on GitHub
- Week 2: tools and MCP (build my own MCP server)
- Week 3: context management, planning, error recovery, subagents, skills
- Week 4: evals, tracing, cost control, guardrails
- Weeks 5–6: portfolio project – agent that investigates alerts with Loki/Grafana

## Done so far
- Day 1: Claude Console, workspace with spend limit, `ant auth login`, hello.ts
- Day 2: system prompts, multi-turn chat (own `messages` array), streaming
  with `finalMessage()`
- Day 3: first tool (`get_weather`), manual tool_use → tool_result round trip
- Day 4: agent loop – runs until stop_reason isn't `tool_use`; MAX_STEPS;
  `max_tokens` check; tools list_files / read_file / search_text routed via
  a `toolHandlers` map; try/catch → `is_error`; read_file blocks paths outside
  the project; output caps; skips node_modules and .git

## Current: Week 1, Day 5 – failure testing
Testing on purpose: missing file, path escape, huge file, runaway loop
(MAX_STEPS=2), truncation (max_tokens=50), vague request. Recording results
in TESTING.md.

## Next
- Days 6–7: measure token usage per step, then reduce it (prompt caching,
  trimming tool results, shorter tool descriptions, model choice, Batch API)
- Days 8–9: polish the codebase-Q&A CLI, README with before/after token
  numbers, push to GitHub

## How to help me
- I'm learning: review and explain, don't write the solution for me.
- Point out bugs and hint at fixes; show code only if I ask.
- Don't use agent frameworks or the SDK tool runner – I'm writing the loop myself.
- Don't add features from later days in the plan (e.g. caching before Day 7,
  MCP before Week 2). If something would need them, tell me instead.
- Keep changes small and ask before editing files.

## Token log
After every big change to the agent's code (a new feature, tool, or prompt/loop
change; not formatting, renames or config), add an entry to the end of tokenUsage.txt:
- the date, what changed, and the test question
- input and output tokens, added up over all API calls for that question, plus the number of calls
- Use the same test question each time, in a fresh chat: "What does this project do?"
- Take the numbers from the `[tokens — in, out]` lines of a real run. If there is no
  run yet, ask me to run it and paste the log. Never estimate or invent numbers.
- Never edit or delete old entries.