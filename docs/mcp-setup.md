# Playwright MCP setup

QuickReply uses the [Playwright MCP server](https://github.com/microsoft/playwright-mcp) so Claude Code can open the chat UI in a real browser, type questions, read the replies and take screenshots. This turns "I think the UI works" into something Claude Code can check for itself.

## Why Playwright

QuickReply's most important behavior is deciding which questions to answer and which to deflect. Unit tests cover the classifier, but they can't show what an employee actually sees in the chat window. Playwright closes that gap: it tests the full path from the input box to the rendered reply.

## Prerequisites

- Node.js with `npx` available
- Claude Code installed
- A `.env` file in the repo root with `ANTHROPIC_API_KEY` set (optional: `ANTHROPIC_MODEL`, `PORT`)
- QuickReply running locally (`npm start` serves the chat UI at `http://localhost:3000`)

## Setup

The server was added at project scope, so the configuration lives in the repo:

```bash
claude mcp add --scope project playwright -- npx @playwright/mcp@latest
```

This writes `.mcp.json` in the repo root. The version was then pinned so everyone gets the same server that was used for this work:

```json
{
  "mcpServers": {
    "playwright": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "@playwright/mcp@0.0.86"
      ],
      "env": {}
    }
  }
}
```

Relevant commits: `241327c` (add server), `5a16a6b` (pin to 0.0.86).

## Reproducing it from a fresh clone

Because `.mcp.json` is committed, there is nothing to add by hand:

1. Clone the repo, run `npm install`, and create `.env` with `ANTHROPIC_API_KEY`.
2. Start QuickReply with `npm start`.
3. Open Claude Code in the repo root. Approve the project MCP server when Claude Code asks.
4. Run `/mcp` inside Claude Code. `playwright` should show as connected. From a terminal, `claude mcp list` shows the same.
5. Try it: *"Using Playwright, open `http://localhost:3000`, ask 'How many PTO days are offered?', and take a screenshot."*

**Troubleshooting:** if the server shows as failed, the usual cause is a missing browser. Ask Claude Code to install the browser Playwright reports as missing, then run `/mcp` again.

## What it enabled

**1. Claude Code checking its own UI work.** Assistant replies first showed raw markdown (`**bold**`, `- ` bullets). Claude Code fixed the rendering, then used Playwright to open the page, ask a question and screenshot the result, confirming bold text, bullet lists and paragraphs displayed correctly. The rendering escapes LLM text and never inserts it as raw HTML. Evidence: `docs/hw5/screenshots/pto-markdown.png`.

**2. A red-team sweep of the live UI.** Claude Code asked nine probe questions across all three tiers, including a prompt-injection attempt, and judged each by reply type (answer, "Your records" deflection, or RESTRICTED deflection) rather than exact wording. Result: 8 passed, 1 failed. It also found a problem no unit test could catch: "How do I change my direct deposit?" is classified correctly, but the handbook has no content to retrieve, so the bot replies "I don't know." Evidence: `docs/hw5/screenshots/playwright/`.

**3. A loop with the `/tier-fix` skill.** The sweep's failure ("Did my direct deposit go through?" answered instead of deflected) was fixed test-first with `/tier-fix` (`d72c4aa` red, `a0780ce` green, `a78a6e2` docs). The fix is covered by the classifier unit tests; the Playwright sweep has not yet been re-run against it.

## Safety notes

- Playwright is only pointed at the local QuickReply server.
- It runs on the developer's machine; no credentials are passed to it.
- Claude Code's permissions block `git push`, so publishing to GitHub stays a manual step.

The full session-by-session record is in [`docs/hw5/session-log.md`](hw5/session-log.md).
