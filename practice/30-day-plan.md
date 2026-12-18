# 30-Day Banking Engineering Practice

Work one task per session. Before coding, create a GitHub issue with a user/problem statement, acceptance criteria, and a test plan. Use a short-lived branch, make a small commit, run relevant checks, self-review the diff, and open a pull request. Write down what you learned in the PR rather than pasting generated implementation without understanding it.

## Week 1: Product and codebase fluency

1. Run both services; draw the request flow from dashboard fetch to rendered account balance.
2. Add loading, empty, and error-state acceptance criteria to a GitHub issue; improve one state and test it.
3. Add a transaction filter by account; cover the API query behavior.
4. Fix a mobile layout issue you can reproduce; verify at 390px and desktop widths.
5. Add keyboard focus and screen-reader labels to one workflow; document the manual check.

## Week 2: API contracts and domain rules

6. Document request/response examples for transfers; add an API test for the documented shape.
7. Add a maximum-transfer policy with a named domain rule and boundary tests.
8. Add an inactive-account transfer test and ensure balances remain unchanged.
9. Add a transaction-detail endpoint with ownership rules explicitly described as demo-only.
10. Add pagination to activity; test ordering and page boundaries.

## Week 3: Reliability and data integrity

11. Add an idempotency key to transfer requests and a duplicate-submission test.
12. Add database constraints for account and transaction invariants; test invalid writes.
13. Add a transfer audit event model and tests; keep it separate from display copy.
14. Add a command to reset demo data safely; test that rerunning seed is non-destructive.
15. Write a short threat model: assets, trust boundaries, abuse cases, and mitigations still missing.

## Week 4: Quality and operational thinking

16. Add API contract tests for malformed transfer inputs.
17. Add frontend tests for transfer review, cancel, and success states.
18. Add an accessible confirmation dialog with focus handling and keyboard tests.
19. Add structured server-side logging for transfer outcomes without logging secrets.
20. Improve CI to run formatting and static checks; keep failures actionable.

## Final stretch: Team habits

21. Review a prior PR as a maintainer; leave comments on correctness, naming, and tests.
22. Refactor one duplicated validation rule without changing behavior; prove it with tests.
23. Add a migration rollback note and verify the migration plan against a clean database.
24. Add a documented API versioning decision and a compatibility test.
25. Add a user-facing confirmation receipt that never exposes full account numbers.
26. Add rate-limit and authorization design notes; do not pretend demo settings are production controls.
27. Run a small performance check on a larger fixture dataset and record the baseline.
28. Fix one issue found by your own manual test pass and add a regression test.
29. Prepare a release checklist covering migration, configuration, security review, monitoring, and rollback.
30. Write a retrospective: what shipped, what was deferred, the risks, and the next three issues.

## Definition of done for each day

- The issue describes a real user or engineering need and testable acceptance criteria.
- The branch contains one focused change and no secrets, local database, or unrelated formatting churn.
- Relevant tests/checks pass, or the PR clearly states the blocker and residual risk.
- The PR explains the behavior change, the verification performed, and any known limitations.