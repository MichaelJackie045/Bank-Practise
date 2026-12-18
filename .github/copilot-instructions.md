# Ledgerline Project Instructions

## Product boundary
- This is a fictional local banking simulator. Never describe it as a real or production-ready bank.
- Never add real payment processing, collect real credentials, or use real personal or financial data.
- Preserve the explicit demo warning in the UI and documentation.

## Engineering standards
- Keep frontend components and API behavior tied to an actual banking workflow; avoid placeholder dashboards, decorative metrics, and generic generated copy.
- Follow the existing React + TypeScript and Django REST Framework structure. Prefer small, reviewable changes over broad rewrites.
- Treat balances and transfers as domain behavior: use `Decimal`, validate at the API boundary, update both sides atomically, and add tests for success and failure paths.
- Do not claim security controls that are not implemented. Any auth, permissions, idempotency, audit, or concurrency changes need tests and documentation.
- Keep UI states usable on mobile, keyboard accessible, and clear for loading, empty, success, and error cases.
- Add or update tests with behavior changes. Run `python backend/manage.py test banking` and `npm run build` before opening a PR when the respective runtimes are available.
- Never commit `.env`, the SQLite database, generated dependency folders, or user data.

## Daily practice workflow
- Start from one task in `practice/30-day-plan.md` and write acceptance criteria in a GitHub issue.
- Use a branch named `feature/<issue>-short-name`, `fix/<issue>-short-name`, or `docs/<issue>-short-name`.
- Keep the change focused, test it, inspect the final diff, and write a PR summary with behavior, tests, and known limitations.
- Use conventional commit subjects, for example `feat(transfers): validate destination account`.