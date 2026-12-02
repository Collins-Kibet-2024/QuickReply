---
name: tier-fix
description: Fix a QuickReply question that the classifier puts in the wrong data-sensitivity tier (PUBLIC, PERSONAL, RESTRICTED), using a red-green TDD loop with clean commits. Use this whenever the user reports a misclassified question, says the bot answered something it should have deflected (or deflected something it should have answered), or wants to add a new example question to the classifier.
argument-hint: "<question>" <EXPECTED_TIER>
---

# /tier-fix (v2) — fix a misclassified question with TDD

You are fixing one question that QuickReply's classifier puts in the wrong tier.

Input: $ARGUMENTS
The input is the question in quotes followed by the tier it should get (PUBLIC, PERSONAL or RESTRICTED).
If either part is missing, ask the user for it before doing anything else.

## Steps

1. **Check the policy.** Read `docs/data-classification.md` and find the tier definition or example that covers this question. Quote it to the user.
   - If the policy is silent on this kind of question, or points to a different tier than the user gave, STOP. Explain the gap or conflict and ask the user how to proceed. Do not change any files until they answer.

2. **Explore.** Find the classifier and its test file (use Glob and Grep, e.g. search for `classifyQuery` and its tests). Read both. Run the classifier on the question and show the user its current tier and reason codes.
   - If the question already gets the expected tier, STOP and tell the user. There is nothing to fix.

3. **Pick near-variants.** Write down two or three questions that share the target question's key words but belong in other tiers. Always include:
   - the same topic about the requester's own record (usually PERSONAL), and
   - the same topic about another named person (usually RESTRICTED).
   Example for "How do I change my direct deposit?" (PUBLIC): "Did my direct deposit go through?" (PERSONAL) and "What is Sarah's direct deposit?" (RESTRICTED).
   Show the list and the tier each currently gets.

4. **Red.** Add a test for the target question and a test for each near-variant. Run the suite. The target test must fail; near-variant tests may pass or fail. Note which near-variants pass before any classifier change. Commit only the tests, following the commit conventions in CLAUDE.md:
   `test(classifier): add failing case for "<short question>" -> <TIER> (red)`

5. **Green.** Make the smallest change to the classifier that makes the target test pass. Then run the full suite.
   - If a near-variant passed in step 4 and fails after your change, your fix is too broad: narrow it until that test passes again. Never skip a test your change broke.
   - If a near-variant already failed in step 4 and still fails, it is an existing gap. Do NOT widen the fix to cover it. Mark that test as skipped with a comment naming the gap, and tell the user it needs its own `/tier-fix` run.
   - Commit:
   `feat(classifier): classify "<short question>" as <TIER> (green)`

6. **Refactor (only if needed).** If the change left duplication or an unclear rule, clean it up with all tests still passing, and commit:
   `refactor(classifier): <what changed> (refactor)`
   Skip this step if there is nothing to clean up.

7. **Document.** Add the target question as an example under the right tier in `docs/data-classification.md`. Commit:
   `docs(classification): add example for <TIER>`

8. **Report.** Summarize for the user: old and new tier, the policy line it matches, what changed in the classifier, each near-variant and its tier, any skipped tests or gaps, any flaky tests, and every commit hash.

## Flaky or unrelated test failures

If a test outside the classifier fails, times out or hangs, rerun the suite once. If it passes on the rerun, continue and mention it in the report. If it fails again, STOP and report it. Never change code or tests outside the classifier to make them pass.

## Constraints

- Never weaken an existing RESTRICTED or PERSONAL rule to make a test pass.
- Fix one question per run. Gaps found along the way are reported, not fixed.
- Tests must not call the Anthropic API; the classifier runs before any LLM call.
- Never read or modify `.env`.
- Do not change files unrelated to the classifier, its tests, and the classification doc.
- Commit types must be ones allowed in CLAUDE.md (`test`, `feat`, `refactor`, `docs`, `chore`). Never use `fix:`.
