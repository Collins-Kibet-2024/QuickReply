# Session Notes

## Session 0 — Nov 22, 2026
- Initialized git repo and npm project
- Added .gitignore to protect .env (API key) and raw data
- Created folder structure (docs, data/handbook, src, tests, public)
- Pushed to GitHub
- Note: first attempt pasted .gitignore contents into terminal by mistake; fixed with heredoc

## Session 1 — Nov 22, 2026

**`/init` baseline**
- Ran `/init` to generate the first `CLAUDE.md` from the PRD and data classification policy (no app code existed yet)
- Flagged a conflict: the generic `~/Desktop/AGENTS.md` describes React + Vite + Tailwind + Supabase; the PRD specifies Express + static HTML + vanilla JS. `CLAUDE.md` follows the PRD
- Added a root `AGENTS.md` that points other agents to `CLAUDE.md`
- Installed Express and Vitest; set `test` (`vitest run`) and `test:watch` scripts; updated the Commands section to match

**Refinement prompt**
- Asked Claude to refine `CLAUDE.md` to cover: project overview with `@docs/PRD.md` and `@docs/data-classification.md` imports, tech stack, architecture decisions, folder structure, coding conventions, testing strategy, commit conventions, do's and don'ts, and context management
- Result: the imports replaced the tier and reason-code details copied in earlier, and Claude proposed a target folder layout (`src/app.js` builds the app with an injected `llmClient`; `src/server.js` is the only place the real Anthropic client is created). Added an AC-based test naming convention and `(red)`/`(green)`/`(refactor)` commit labels

**After reviewing the diff**
- Accepted Claude's proposed folder layout and AC-based test naming
- Resolved conflicts with `~/Desktop/AGENTS.md` in favor of the refinement prompt: tests go in `tests/` (not colocated), and commits use plain conventional commits (no required issue number)
- The ES-modules convention required `"type": "module"` in `package.json`; committed that separately (`chore: switch package to ES modules`) so the docs and config match

**Permissions setup**
- Added `.claude/settings.json`:
  - Allow: `npm test`, `npx vitest`, `npm install`, read-only git commands, `git add`/`git commit`, and edits under `src/`, `tests/`, `public/`
  - Deny: reading `.env`, `.env.*`, and `data/raw/**`; `git push`
- Verified: the deny rule blocked Claude's `git push` right away, so pushes are done manually
- Open gap: `Read` deny rules don't stop shell reads like `cat .env`; consider Bash deny patterns or the sandbox

## Session 2 — Nov 23, 2026

**F1 safety fixes before F2**
- Explored the classifier, tests, and handbook before starting F2. Running the policy doc's examples through the classifier found two unsafe results:
  - "Why is Dan on leave?" was `PUBLIC` because of the `leave` keyword, so it would have reached the LLM
  - "What's my salary compared to Jen's?" was `PERSONAL` because the first matching rule (`SELF_RECORD`) won
- Pulled AC1.7 forward and part of AC1.2, using TDD (red → green):
  - The classifier now checks every rule; the most restrictive tier wins, and `reasons` lists only the winning tier's codes
  - New `MEDICAL_ACCOMMODATION` rule covers another person being on leave or FMLA, or having an accommodation
  - The generic compensation rule skips "my salary"; a separate rule catches comparisons ("vs", "compared to", "than")
- Updated the PRD (AC status), `data-classification.md` (how reasons work with multiple matches), and the CLAUDE.md status line

**Decisions**
- Broadening the PUBLIC keywords was first deferred, then pulled forward in the same session (see below)
- `redactPII` starts as a no-op stub when F2 wires it in; the real version comes with AC1.5

**PUBLIC coverage (pulled forward)**
- PUBLIC now recognizes every handbook topic: expenses, travel, PTO and accrual, 401(k), vesting, benefits, insurance, dental, vision
- That alone would have made "What is Sarah's PTO balance?" PUBLIC, so the same change adds an `OTHERS_RECORD` rule (RESTRICTED) for possessives that point at a person ("Sarah's", "my coworker's"), excluding contractions and "Lumen's" / "New Year's"
- Closed the bare-name gap: a capitalized word mid-sentence that isn't on a not-a-person list (holidays, months, weekdays, Lumen, program names) is `OTHERS_RECORD`. Logic lives in `src/classifier/person-names.js`
- Remaining limits, documented in the edge-case table: lowercase names are missed ("is dan on pto?"), and places or brands are over-restricted ("PTO policy in California")

**F2: retrieval and chat endpoint**
- Built in 8 steps, each with red and green commits; 117 tests pass. No test calls the real Anthropic API
- `src/retrieval/`: `loadHandbook` splits each file into `##` sections (22 total); `retrieveHandbook(text, sections)` scores keywords with titles weighted 3x and returns the top 3. It takes sections as an argument so file I/O stays in `server.js`
- `src/llm/`: `buildGroundedPrompt` (fixed system prompt with the exact "I don't know — please contact HR." fallback) and `createAnthropicLlm`, which uses `claude-opus-5-5` at low effort with the API's server-side fallback on refusals
- `POST /api/chat` returns `{ kind, tier, answer, sources }`, where `kind` is `answer`, `deflection`, `redirect`, or `no_match`. Every RESTRICTED and PERSONAL example from the policy doc is tested to reach neither retrieval nor the LLM
- Bad input gets 400, LLM failures get 502 with a generic message, and logs contain only request ID, tier, reason codes, and an error name
- Smoke-tested `npm start` with RESTRICTED and PERSONAL questions only, so no API call was made
- Open: "When is my next performance review?" is RESTRICTED, not PERSONAL as the policy doc lists it (safe, but inconsistent). A live PUBLIC question still needs a manual check with a real key

**F2 by phase (Explore → Plan → Implement → Commit)**
- **Explore:** Read the classifier, its tests, and the handbook before writing F2 code. Running the policy doc's examples through `classifyQuery` found the two unsafe results above, so they were fixed first: a question classified PUBLIC goes to the LLM, so it has to be truly public
- **Plan:** Split F2 into 8 test-first steps, each tied to an AC: section parsing and loading (AC2.1), keyword scoring (AC2.1, AC2.5), the grounded prompt (AC2.3), the Anthropic wrapper (AC2.3), `createApp` with classify-first deflections (AC2.2), PUBLIC answers with sources and the no-match case (AC2.3–AC2.5), error handling and clean logs, and the `server.js` entry point. I/O stays at the edges: retrieval takes sections as an argument, and the LLM client is injected
- **Implement:** Each step started with a failing test, then the code to make it pass. Added `src/retrieval/`, `src/llm/`, `src/routes/chat.js`, `src/app.js`, `src/server.js`, and the `redactPII` stub. Finished with 8 test files and 117 passing tests, all using a mocked LLM client
- **Commit:** 16 commits from `0404d6e` to `a9cbf33`, in `(red)`/`(green)` pairs scoped `retrieval`, `llm`, `routes`, and `server`, plus a final `docs:` commit for the CLAUDE.md status and commands. The `git push` deny rule still applies, so the push is done manually

## Session 3 — Dec 3, 2026

**F3: chat UI**
- `createApp` now serves `public/` with `express.static`, resolved relative to `src/app.js` so it doesn't depend on the working directory
- `public/index.html` + `styles.css` + `app.js`: plain HTML, CSS and vanilla JS with no build step. The page shows the AC3.3 policy-only notice above the message list
- `public/chat-view.js` holds the pure helpers (`isSendable`, `toBotMessage`, `errorMessage`), which Vitest unit-tests in node; `app.js` only wires up the DOM
- Deflections (`kind: deflection`, RESTRICTED) and redirects (`kind: redirect`, PERSONAL) render as amber cards labeled "Contact HR" and "Your records". An unknown `kind` falls back to the deflection card
- Send is disabled when the input is blank and while a request is pending; a "Thinking…" bubble shows while waiting. Errors (400, 5xx, network) show a friendly message, never server text. All text goes in through `textContent`
- Tests: `tests/app/serve-ui.test.js` (page, assets, AC3.3 notice, and a guard that no served file contains a key or Anthropic endpoint) and `tests/public/chat-view.test.js`. 153 tests pass

**Verification (Playwright MCP)**
- Drove the page against a throwaway harness: real app and handbook, fake LLM with a 2.5 s delay that throws on "dental". No real API calls
- Confirmed: Enter and click both send; blank and whitespace input send nothing; Send and the input are disabled with the loading bubble during a request, and a second click doesn't double-send; RESTRICTED and PERSONAL cards are visually distinct; a 502 and a refused connection both show the friendly error; the only requests are same-origin
- Open: a live PUBLIC question through the UI with a real key has not been tried
