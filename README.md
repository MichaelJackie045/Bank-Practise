# Ledgerline

Ledgerline is a local banking-workflow practice project built with React, TypeScript, Django REST Framework, and SQLite. It includes a personal banking dashboard, account activity search, a reviewed internal-transfer flow, demo card controls, seeded data, and backend tests.

> **Practice simulator only.** This project has no real authentication, payment rails, identity checks, encryption/key management, or production security review. It uses fictional data and must never be connected to real accounts, payment providers, or customer data. The demo API is intentionally unauthenticated.

## Requirements

- Python 3.12 or newer
- Node.js 20 or newer with npm

## Run locally (Windows PowerShell)

In the project root, create and activate a Python environment, then install the backend packages:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Create the local database and fictional customer data:

```powershell
python backend\manage.py migrate
python backend\manage.py seed_demo
python backend\manage.py runserver
```

In a second terminal at the project root:

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://127.0.0.1:5173`). The API is at `http://127.0.0.1:8000/api/health/`. Both servers must remain running. The seeded profile is Alex Morgan; no sign-in is required.

For subsequent starts, run the Django server and `npm run dev` in separate terminals. The seed command is safe to rerun: it creates the sample profile only once and does not reset balances or transactions.

## Useful commands

```powershell
python backend\manage.py test banking
python backend\manage.py check
python backend\manage.py makemigrations --check --dry-run
npm run build
```

## API surface

- `GET /api/health/` reports service availability.
- `GET /api/dashboard/` returns the fictional customer's profile, accounts, recent activity, and cards.
- `GET /api/transactions/?search=coffee&direction=out` searches recent transactions. `direction` accepts `in` or `out`.
- `POST /api/transfers/` accepts `source_id`, `destination_id`, `amount`, and optional `description` for an internal demo transfer.
- `POST /api/cards/<id>/toggle-freeze/` toggles a fictional card's frozen state.

Transfer validation rejects non-positive or sub-cent amounts, same-account transfers, inactive/missing accounts, currency mismatches, and amounts over the available balance. The operation and paired ledger records run inside a database transaction. SQLite is chosen for setup simplicity; it is not evidence that production concurrency, authorization, audit, or regulatory requirements are solved.

## Working like a team

Use the daily track in [practice/30-day-plan.md](practice/30-day-plan.md). Pick one task per work session, create a GitHub issue with acceptance criteria, work on a short-lived branch, add or update tests, and open a small pull request against your own `main` branch. Review the diff as if another engineer will maintain it. Do not commit generated databases, secrets, or real personal/financial data.

To publish this folder as a new GitHub repository, create an empty repository on GitHub, then run these commands from the project root (replace the remote with your repository):

```powershell
git init -b main
git add .
git commit -m "chore: scaffold Ledgerline banking practice app"
git remote add origin https://github.com/YOUR-USERNAME/ledgerline.git
git push -u origin main
```

For each practice day, open an issue from the feature or bug template, create a branch such as `feature/7-transfer-limit`, make a focused change, run the checks, push the branch, and open a pull request using the repository template. Let CI finish and review your own diff before merging.

Project-specific collaboration and quality rules are in [.github/copilot-instructions.md](.github/copilot-instructions.md). GitHub Actions runs the Django test suite and the frontend production build on pushes and pull requests.

## Scope and next production-grade exercises

The app is deliberately a portfolio simulator, not a financial product. A realistic next iteration would start with threat modeling and a written domain model, then add authenticated ownership checks, audit history, idempotent transfer requests, stronger database constraints, a PostgreSQL test environment, accessibility and API contract tests, and operational observability. Do not wire up real money movement as a practice shortcut.