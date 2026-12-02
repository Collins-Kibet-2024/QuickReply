---
name: tier-fix
description: Fix a QuickReply question that the classifier puts in the wrong data-sensitivity tier (PUBLIC, PERSONAL, RESTRICTED), using a red-green TDD loop with clean commits. Use this whenever the user reports a misclassified question, says the bot answered something it should have deflected (or deflected something it should have answered), or wants to add a new example question to the classifier.
argument-hint: "<question>" <EXPECTED_TIER>
---

# /tier-fix — fix a misclassified question with TDD

You are fixing one question that QuickReply's classifier puts in the wrong tier.

Input: $ARGUMENTS
The input is the question in quotes followed by the tier it should get (PUBLIC, PERSONAL or RESTRICTED).
If either part is missing, ask the user for it before doing anything else.

## Steps

1. **Check the policy.** Read `docs/data-classification.md` and confirm the expected tier matches the tier definitions there. Tell the user which definition the question falls under.

2. **Explore.** Find the classifier and its test file (use Glob and Grep, e.g. search for the classify function and its tests). Read both. Show the user what tier the question currently gets and why.

3. **Red.** Add one test case asserting the question gets the expected tier. Run the test suite and confirm the new test fails. Commit only the test:
   `test(classifier): add failing case for "<short question>" -> <TIER>`

4. **Green.** Make the smallest change to the classifier that makes the new test pass. Run the full test suite and confirm everything passes. Commit:
   `fix(classifier): classify "<short question>" as <TIER>`

5. **Document.** Add the question as an example under the right tier in `docs/data-classification.md`. Commit:
   `docs(classification): add example for <TIER>`

6. **Report.** Summarize for the user: the old tier, the new tier, what changed in the classifier, and the three commit hashes.

## Constraints

- Never weaken an existing RESTRICTED or PERSONAL rule to make a test pass.
- Tests must not call the Anthropic API; the classifier runs before any LLM call.
- Never read or modify `.env`.
- Do not change files unrelated to the classifier, its tests, and the classification doc.
