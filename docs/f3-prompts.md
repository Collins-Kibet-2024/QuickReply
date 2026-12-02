# F3 — Web chat UI: Explore → Plan → Implement → Commit prompts

Copy-paste prompts for building F3 (AC3.1–AC3.3) in one short round. Run `/clear` before starting, as CLAUDE.md asks between features.

## What F3 builds on

- `POST /api/chat` takes `{ message }` and returns `{ kind, tier, answer, sources }`.
  - `kind` is one of `answer`, `deflection`, `redirect`, or `no_match`
  - `sources` is `[{ title, source }]`, and it's empty for anything other than `answer`
  - Errors come back as `{ error }` with status 400, 413, 502, or 500
- `createApp` in `src/app.js` mounts only `/api` right now. It doesn't serve static files yet.
- `public/` is empty.
- No framework and no build step (CLAUDE.md). Markdown has to be rendered in plain browser JS.

## Design decisions to settle in Plan

1. **Markdown rendering.** I recommend a small, hand-written `renderMarkdown(text)` in `public/js/render-markdown.js`, written as a pure ES module so Vitest can import it directly. It should escape all HTML first, then handle paragraphs, `**bold**`, `*italic*`, `` `code` ``, `-` and `1.` lists, and headings. It should not support raw HTML or links (or only `https:` links). LLM output is untrusted, so escaping first is the XSS defense. The other option is vendoring `marked` + `DOMPurify` into `public/vendor/`. That covers more markdown, but it's more code to check, and the vendored files have to be committed.
2. **Which replies get markdown.** Only `kind: "answer"`. Deflection, redirect, and no-match replies are fixed server strings, so render them as plain `textContent`.
3. **Deflection styling (AC3.2).** Show `deflection` and `redirect` as a "Contact HR" card: a different background, a left border, an icon or label, and `hr@lumen.example` as a `mailto:` link. `no_match` gets a lighter "not in the handbook" style. Never show `tier` or reason codes to the user.
4. **Testability without jsdom.** Keep DOM-free logic in pure modules (`renderMarkdown`, plus a `describeReply(response)` that maps `kind` to `{ variant, html | text, sources }`) and unit-test those. Use Supertest to check that `GET /` serves the page and the notice. Add jsdom only if you really want DOM tests.
5. **Security headers.** Consider a strict `Content-Security-Policy` (`default-src 'self'`) on static responses. It's cheap with no inline scripts, and it backs up the escaping.

---

## 1. Explore (read-only)

```
We're starting F3 (web chat UI, AC3.1–AC3.3 in docs/PRD.md). This is the Explore phase: read only, don't write or change any files.

Read src/app.js, src/routes/chat.js, src/server.js, tests/routes/chat.test.js, and the F2 entries in docs/session-notes.md. Then tell me:
1. The exact response shapes from POST /api/chat for each `kind` (answer, deflection, redirect, no_match) and for errors (400/413/502/500).
2. How createApp would need to change to serve public/ with express.static, and whether that could affect the existing /api routes or the JSON error handler.
3. What markdown the LLM is likely to return, based on the system prompt in src/llm/grounded-prompt.js (lists? bold? headings?).
4. How Vitest is configured. Can a test import an ES module from public/js/ directly? Is jsdom installed?
5. Any risks: XSS from rendering LLM output, raw user text showing up in logs, the API key reaching the browser.

Don't propose code yet. End with a short list of open questions.
```

**Checkpoint:** Confirm the response contract and that nothing in `public/` can see the API key or call Anthropic.

## 2. Plan (switch to plan mode with Shift+Tab)

```
Plan F3 as small TDD steps, each tied to an AC. Constraints from CLAUDE.md: one static HTML page plus vanilla JS, no framework, no build step, named exports only, kebab-case files, tests in tests/ mirroring the source path (for example tests/public/render-markdown.test.js).

Requirements:
- AC3.1: type a question and see the reply in a chat layout (user bubble right, assistant left, a "thinking…" state, input disabled while waiting, Enter sends).
- Render markdown for kind "answer" with a hand-written, escape-first renderMarkdown (paragraphs, bold, italic, inline code, bulleted and numbered lists, headings; no raw HTML). List the sources under the answer as "Source: <title> (<file>)".
- AC3.2: deflection and redirect replies show as a visually distinct "Contact HR" card, rendered as plain text with a mailto:hr@lumen.example link. no_match gets its own lighter style. Never show tier or reason codes.
- AC3.3: a short visible notice that the assistant only answers general policy questions and won't look up personal or other people's records.
- Errors (400/502/network) show a friendly inline message, not a stack trace or raw JSON.
- Accessibility: <label> on the input, aria-live="polite" on the message list, visible focus, works at phone width.

For each step, give: the failing test (file and AC-named test title), the minimal code to make it pass, and the commit messages ((red)/(green)). Include a step for serving public/ from createApp, with a Supertest test that GET / returns HTML containing the AC3.3 notice and that /api/chat still behaves the same. Point out anything that would need jsdom, and suggest a way to avoid it.
```

**Checkpoint:** Before approving, check that the plan escapes HTML before applying markdown, renders deflections as text and not markdown, and includes no CDN scripts.

## 3. Implement (TDD, one step at a time)

Kick-off:

```
Implement the approved F3 plan step by step with strict TDD. For each step: write the failing test, run `npm test -- <file>` and show me it fails for the right reason, then write the minimum code to pass, then run the full `npm test`. Stop after each green so I can review before you commit.
```

Useful follow-up prompts during the round:

```
Add XSS tests for renderMarkdown: `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, `[x](javascript:alert(1))`, and `**<b>hi</b>**` must all come out escaped with no live tags or javascript: URLs.
```

```
Add tests for describeReply: each kind (answer, deflection, redirect, no_match) maps to the right variant; only "answer" gets markdown HTML; deflection and redirect never include tier or reasons; sources show only for "answer".
```

```
Manual check: start the server with `npm start` and walk me through what to look for at http://localhost:3000 with these questions. Only the first one calls the real API:
1. "How does PTO accrual work?" (markdown answer + source)
2. "What does Sarah on my team make?" (Contact HR card)
3. "What is my salary?" (self-service redirect card)
4. "How do I adopt a pet?" (no-match style)
5. An empty message (should be blocked or deflected, never sent to the LLM)
```

## 4. Commit

```
Review the F3 diff and group it into conventional commits that follow the TDD steps, for example:
  test(ui): AC3.1 GET / serves the chat page (red)
  feat(app): serve public/ with express.static (green)
  test(ui): renderMarkdown escapes HTML and renders lists (red)
  feat(ui): escape-first markdown renderer (green)
  test(ui): AC3.2 deflections map to a Contact HR card (red)
  feat(ui): chat page with distinct deflection styling (green)
Then update docs: the CLAUDE.md status line (F3 covers AC3.1–AC3.3), and a docs/session-notes.md entry with an Explore/Plan/Implement/Commit breakdown like the F2 one. Show me the commit list before committing. Don't push (the push is manual).
```

## Done when

- [ ] `npm test` passes, with at least one AC-named test each for AC3.1, AC3.2, and AC3.3
- [ ] The XSS cases render as inert text
- [ ] Deflection and redirect cards look clearly different from answers in the browser
- [ ] No inline scripts, no CDN scripts, no API key or model calls in `public/`
- [ ] CLAUDE.md status and session notes are updated
