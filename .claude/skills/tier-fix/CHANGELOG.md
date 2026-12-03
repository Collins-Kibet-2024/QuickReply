# /tier-fix changelog

## v2 — December 2, 2026

Every change below comes from something observed while building and running v1 (see [`docs/hw5/session-log.md`](../../../docs/hw5/session-log.md)).

| Change | What happened in v1 | Why v2 is better |
| --- | --- | --- |
| Commit messages follow CLAUDE.md (`test`/`feat`/`refactor`/`docs`, with `(red)`/`(green)`/`(refactor)` labels); `fix:` banned | v1's commit templates used `fix:` and had no `(red)`/`(green)` labels, so the first run's commits broke CLAUDE.md | Git history matches the project's own TDD conventions without relying on Claude Code to notice |
| New step 3: test near-variants in the other tiers before the green commit | Fixing "How do I change my direct deposit?" made "Did my direct deposit go through?" PUBLIC instead of PERSONAL. Found only in the report, after all commits | Side effects of a fix show up as tests before anything is committed |
| A near-variant that passed before the fix and fails after it means the fix is too broad: narrow it, never skip the test | v1 had no near-variant tests, so a fix could break a correct case unnoticed | A skip can't hide a regression the fix itself caused; only pre-existing gaps are skipped |
| Gaps found along the way are reported and skipped, not fixed in the same run | v1 had no rule for this | Keeps each run to one question and one clean red-green cycle |
| Flaky-test rule: rerun once, report, never patch unrelated code | `npm test` hung once and `chat.test.js` timed out once in the first run | A slow or flaky test can't stall the run or tempt an unrelated "fix" |
| Stop if the policy is silent or conflicts with the requested tier | The pre-run tier check showed the policy says nothing about salary ranges for a role | Policy decisions stay with the user, not the skill |
| Stop if the question already has the expected tier | The pre-run check showed "Is my coworker Sam on leave?" was already correct, so a red test could not fail | No fake red step |
| Optional refactor step | v1 went straight from green to docs | Completes the red-green-refactor cycle |

## v1 — December 2, 2026

First version: policy check, explore, red, green, document, report, plus four constraints. Archived in `versions/v1.md`.
