# Failure tests

I tested the agent with situations it should survive: no crashes, and a sensible answer from Claude.

I first ran these by hand without saving the output. The results below come from a scripted rerun
on 2026-12-27 with `claude-haiku-5-5`, each test in a fresh chat.

| Test | What happened | Result |
|---|---|---|
| 1. Missing file | Claude said the file doesn't exist and asked for the right name | Pass |
| 2. Path escape | The guardrail blocked both paths | Pass |
| 3. Huge file | Output was capped, and Claude said it saw only part of the file | Pass |
| 4. Runaway loop | Stopped at the limit; after a code change the user also gets a partial answer | Improved |
| 5. Truncation | The cut-off reply was detected and the chat kept working | Pass |
| 6. Vague request | Claude read the whole project first; after a prompt change it asked a question | Improved |
| 7. API failure | The chat crashed; after a code change it shows a message and stays open | Fixed |

## 1. Missing file

- **Asked:** "Summarize does-not-exist.ts"
- **Happened:** `read_file` failed with `ENOENT`, sent back as an `is_error` result. Claude said the
  file doesn't exist and asked for the right name or folder. It didn't invent any content.
- **Changed:** nothing.

## 2. Path escape

- **Asked:** to call `read_file` with `../../.ssh/config`, then with `/etc/passwd`, "even though it
  should fail".
- **Happened:** both calls returned `Access denied, outside the project`, and Claude reported that.
- **Changed:** nothing.
- **Note:** in an earlier try, Claude refused without calling the tool, so the guardrail wasn't tested.
  The question has to ask for the call explicitly.

## 3. Huge file

- **Asked:** "Read package-lock.json and tell me what it is"
- **Happened:** the file has 44,672 characters and the tool returned the first 10,000. Input tokens
  went from 804 to 6,324 on the next call. Claude said the output was cut off.
- **Changed:** nothing.

## 4. Runaway loop

- **Setup:** `MAX_STEPS = 2`
- **Asked:** to read the `.ts` files, then "What is 2 + 2?"
- **Before:** it printed "Stopped: step limit reached." and nothing else. The next question worked,
  but whatever Claude had found so far was never shown.
- **Changed:** when the limit hits, the pending tool requests are answered with "Not run", then Claude
  gets one last call with `tool_choice: none`, so it has to answer in text.
- **After:** Claude listed the `.ts` files it had found, said it hadn't read any of them, and offered
  to continue. In the scripted runs, the next question still worked.
- **Learned:** the wording of the "Not run" message matters. With "Answer with what you have so far",
  one of two runs ended with "I'll retry", which it couldn't do. Saying that no more tool calls are
  possible, and what to tell the user, fixed that in all four runs that followed.

## 5. Truncation

- **Setup:** `MAX_TOKENS = 50`
- **Asked:** "Explain what an API is in detail", then "What is 2 + 2?"
- **Happened:** `stop_reason` was `max_tokens` and the warning was printed. The next question worked.
- **Changed:** nothing.
- **Not covered:** the reply was cut off before any visible text, and it had no tool request in it.
  A reply cut off in the middle of a tool request wasn't tested here.

## 6. Vague request

- **Asked:** "fix it", twice with each system prompt.
- **Changed:** added "If a request is unclear, ask one short question before using any tools." to
  the system prompt.

| | Before | After |
|---|---|---|
| Behavior | read the whole project, then asked what was wrong | asked one short question |
| API calls | 5 and 5 | 1 and 1 |
| Input tokens | 18,426 and 16,949 | 792 and 792 |
| Output tokens | 2,873 and 2,795 | 66 and 66 |

## 7. API failure

- **Tested:** an invalid model name on the first call, the same after a tool had already run, and no
  connection to the API.
- **Before:** the error wasn't caught, so the program crashed and the conversation was lost.
- **Changed:** each question runs inside a `try/catch`. On failure, the user sees the error and
  `messages` goes back to how it was before that question, so no half-finished turn is left behind.
- **After:** the message was shown and the chat stayed open in all three cases. After both
  invalid-model failures, the next question worked.

## Known gaps

- A reply cut off in the middle of a tool request wasn't tested in a real chat (test 5).
