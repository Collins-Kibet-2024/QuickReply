# Project board plan

Plan for the `QuickReply Scrumboard` GitHub Project (Projects v2, user-level, linked to `Collins-Kibet-2024/QuickReply`). It was written before any labels, issues or board were created.

## Inventory basis (Dec 3, 2026)

- `main` is the only branch. There are no open PRs, no unmerged branches, and no existing issues. Three empty "untitled" projects exist (#1–#3). None of them is named `QuickReply Scrumboard`, so a new project is created and the empty ones are left alone.
- `npm test`: 8 files, 129 tests, all passing. No skipped or `.todo` tests, and no TODO or FIXME comments in `src/` or `tests/`.
- `src/classifier/redact-pii.js` is a documented no-op until AC1.5.
- `public/` does not exist yet. F3 has only the prompt plan in `docs/f3-prompts.md`.
- Spot checks of `classifyQuery` against the policy doc:
  - "I am dealing with a medical issue and need time off" → `PUBLIC`. The policy says `RESTRICTED`, so this text would reach the LLM. **Privacy bug.**
  - "Did my direct deposit go through?" → `PUBLIC`. It should be `PERSONAL` (regression from `8cf3e0a`, deferred until after HW5).
  - "When is my next performance review?" → `RESTRICTED` with no reasons. The policy lists it as `PERSONAL`. This is safe but inconsistent.
  - Salary-range questions ("salary range for a SWE II", "pay ranges for my level") → `RESTRICTED`, but no test pins this and the policy doc doesn't mention ranges.
  - Performance, firing and PII questions are `RESTRICTED` only through the no-match default (empty `reasons`), not through their own reason codes.

## Labels

Created with `gh label create --force`: `feature`, `bug`, `security`, `testing`, `ui`, `docs`, `hw4`, `hw5`, `tech-debt`.

## Status options

Backlog, To-do, In Progress, In Review, Done. These replace the default options of the built-in Status field through `updateProjectV2Field`. If that fails, a custom "Stage" field with the same options is used instead.

## Issues

| # | Title | Status | Labels | Summary |
|---|---|---|---|---|
| 1 | Classify questions into PUBLIC, PERSONAL, and RESTRICTED tiers | Done | feature, security, testing, hw4 | F1 rule-based `classifyQuery` (AC1.1, 1.3, 1.4, 1.6, 1.7, partial 1.2), built with strict TDD |
| 2 | Route each tier through POST /api/chat | Done | feature, security, hw4 | Classify first; RESTRICTED and PERSONAL get fixed replies and never reach retrieval or the LLM (AC2.2) |
| 3 | Answer PUBLIC questions from handbook excerpts with sources | Done | feature, testing, hw4 | Keyword retrieval, grounded prompt, cited sources, and no-match without an LLM call (AC2.1, 2.3–2.5) |
| 4 | Write CLAUDE.md project guide | Done | docs, hw4 | CLAUDE.md with PRD and policy imports, conventions, TDD strategy, and commit rules |
| 5 | Configure Claude Code permissions | Done | security, hw4 | `.claude/settings.json` allowlist, plus deny rules for `.env`, `data/raw/**`, and `git push` |
| 6 | Build /tier-fix Claude Code skill | Done | feature, testing, hw5 | Project skill that fixes misclassified questions with red-green TDD (v1, then v2) |
| 7 | Build the web chat UI | In Progress | feature, ui | F3 static page plus vanilla JS: chat layout, "Contact HR" cards, and policy notice (AC3.1–3.3) |
| 8 | Add Playwright MCP end-to-end tests for the chat UI | To-do | testing, ui, hw5 | Drive the real UI through the Playwright MCP server to verify AC3.1–3.3 and deflection flows |
| 9 | Keep salary-range questions RESTRICTED | To-do | security, testing | Pin with tests and policy text that salary ranges and bands are RESTRICTED, since they can reveal a colleague's pay |
| 10 | Restrict sensitive personal disclosures | To-do | bug, security | "I'm dealing with a medical issue…" is PUBLIC today and would reach the LLM; the policy says RESTRICTED |
| 11 | Verify a live PUBLIC answer with a real API key | To-do | testing | Manual smoke test of one PUBLIC question end to end, which is still open from Session 2 |
| 12 | Classify direct-deposit status questions as PERSONAL | Backlog | bug | "Did my direct deposit go through?" is PUBLIC; it should be PERSONAL. Deferred until after HW5 |
| 13 | Classify "my next performance review" as PERSONAL | Backlog | bug | Policy example is PERSONAL; the classifier returns RESTRICTED with no reasons |
| 14 | Detect PII and implement redactPII (AC1.5) | Backlog | feature, security | SSN, bank and routing numbers → RESTRICTED with `PII_DETECTED`; real redaction for logs and LLM output |
| 15 | Restrict performance, investigation, and protected-characteristic questions (AC1.2) | Backlog | feature, security | Give the rest of AC1.2 its own rules and reason codes instead of relying on the no-match default |
| 16 | Detect lowercase person names | Backlog | security, tech-debt | "is dan on pto?" is PUBLIC; a known gap in the bare-name rule |
| 17 | Stop over-restricting place and department names | Backlog | tech-debt | "PTO policy in California" and "Engineering onboarding checklist" are wrongly RESTRICTED |
| 18 | Block shell reads of .env | Backlog | security, tech-debt | `Read` deny rules don't stop `cat .env`; add Bash deny patterns or the sandbox |
| 19 | Answer Tier 1 questions from an HRIS behind SSO | Backlog | feature, security | PRD §10: real PERSONAL answers once authentication exists |
| 20 | Layer LLM-assisted classification on the rule-based classifier | Backlog | feature, security | PRD §10: catch paraphrases the rules miss, without sending RESTRICTED text to the LLM |
| 21 | Build an HR analytics dashboard of question volume and topics | Backlog | feature | PRD §10: tier and reason-code counts only, with no raw text |
| 22 | Integrate QuickReply with Slack or Teams | Backlog | feature | PRD §10: same classify-first pipeline in chat tools |

Issues in **Done** are closed as completed, with a comment that lists the commits that delivered them.

## Classification calls to confirm

- **#6 `/tier-fix` skill.** The request listed the custom skill as To-do, but `.claude/skills/tier-fix/` is committed with a v1 (`0f044b5`), a v2 (`a68c9e3`), a changelog, and three runs in history. It is planned as Done. Reopen it and move it to To-do if the HW5 skill deliverable means a different skill.
- **#7 Web chat UI.** Planned as In Progress as requested, although no UI code is committed yet. The only F3 artifact is `docs/f3-prompts.md`.
- **#10 sensitive disclosures.** Placed in To-do rather than Backlog, because it is a live privacy gap on a PUBLIC path to the LLM.

## Execution results (Dec 3, 2026)

- **Project:** [QuickReply Scrumboard](https://github.com/users/Collins-Kibet-2024/projects/4) (#4), linked to the repo.
- **Status field:** the built-in Status field was updated in place with `updateProjectV2Field`. Its options are now exactly Backlog, To-do, In Progress, In Review, Done, so no custom "Stage" field was needed.
- **Labels:** all nine were created or updated with `--force`.
- **Issues:** #1–#22 were created in the order of the table above, so the `#` column is the GitHub issue number. All 22 are on the board with the planned Status. #1–#6 are closed as completed, each with a comment listing its commits.
- **Change during execution:** while the board was being built, F3 work appeared on the local branch `feat/f3-chat-ui` (8 commits, not pushed, no PR). #7 stays **In Progress** and has a comment listing those commits. Move it to **In Review** when a PR is opened.
- **Commit links:** the commit hashes cited in issues and comments become links on GitHub only after local `main` is pushed. `origin/main` is at `dee1410`.
