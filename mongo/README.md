# Personal Expense Tracker

DESN31927 · Project 2. An English HTML/CSS/JavaScript website with a Node.js + Express API and a MongoDB Atlas connection.

The goal is to help users understand daily spending and make more informed choices about future expenses. The form has exactly three required inputs: `category`, `amount`, and `date`. MongoDB's driver generates `_id` automatically.

## Files

```text
frontend/
  index.html       Page structure and accessible form
  style.css        Desktop and mobile layout
  app.js           CRUD interactions and real-data statistics
  api-client.js    Netlify-first reads, backup selection, single-attempt writes
  config.js        Optional separate backend URL; no secrets
backend/
  .env.example     Environment variable template
  src/
    server.js      Local/Render server startup
    database.js    Shared MongoDB connection pool and retry
    app.js         Express API and static frontend hosting
    expense.js     Shared input rules
  test/            Validation and real MongoDB integration tests
netlify/functions/
  api.mjs          Netlify backend entry point (same Express routes)
docs/
  DESIGN.md        Implementation reference, UML, schema and system map
  DEVELOPMENT_LOG.md  Actual steps and test evidence
  DEPLOYMENT.md    Atlas, Compass, GitHub and hosting instructions
```

## Run locally

Use Node.js 22 or newer. From this project directory:

```sh
npm ci
cp backend/.env.example backend/.env
```

Edit **backend/.env** locally. Set `MONGODB_URI` to your Atlas connection string, and `MONGODB_DB` to `personal_expense_tracker`. Use an Atlas database user permitted to read and write this database and allow your current IP in Atlas network access. Do not put credentials in chat, screenshots, frontend JavaScript or GitHub.

```sh
npm start
```

Open **http://localhost:3000**. The same Express server serves the frontend and API, so no separate frontend server is required. For development, `npm run dev` restarts the server after backend edits; refresh the browser after frontend edits.

Without `MONGODB_URI`, the layout can be previewed, but the API returns 503 and saving is unavailable. This state is clearly shown in the interface. There is no hidden sample data or localStorage fallback. Double-clicking `frontend/index.html` previews the layout only; use the Express URL for database functions.

## Use the website

1. Choose a category, enter a positive CAD amount with up to two decimals, and choose a date.
2. Select **Add expense**. The new row appears only after the server confirms it was saved.
3. Select **Edit** beside a record, change its values, then **Save changes**. **Cancel editing** exits without saving.
4. Select **Delete** and review the confirmation dialog. **Keep expense** cancels.
5. The two summary cards show total spending and spending for a selected month. Use the Month selector to view any month. The monthly donut and its legend show category percentages and amounts for that month only. The separate category bars summarize all recorded expenses; the record count remains below the table.
6. Select **Refresh** to load the current database state, including changes made in another browser window or Compass.

## Online links

- Frontend: https://thunderous-cupcake-17b4f3.netlify.app/
- Primary same-site API: https://thunderous-cupcake-17b4f3.netlify.app/api/expenses
- Primary database health: https://thunderous-cupcake-17b4f3.netlify.app/api/health
- Render backup API: https://personal-expense-tracker-khbl.onrender.com
- GitHub: https://github.com/Gangue001/personal-expense-tracker

The frontend prefers same-origin `/api` requests (`window.EXPENSE_API_BASE = ''`). On the public classroom site only, failed GET requests (network failures, unavailable service or invalid JSON) can fall back to the existing Render API. A successful read selects the host for subsequent writes. POST, PUT and DELETE are sent exactly once and are never automatically retried on another host. Refresh tries Netlify first again. Local development and preview sites do not silently use the production backup.

The repository-root `netlify.toml` sets base `mongo`, publish `frontend`, and functions `netlify/functions`. Netlify reads `MONGODB_URI` and `MONGODB_DB` from its Functions environment. Secrets never belong in `config.js` or `netlify.toml`. The local `npm start` workflow remains supported.

On 28 November 2026, the user explicitly approved a non-expiring Atlas `0.0.0.0/0` rule for a public demonstration and saved it themselves. A read-only Atlas check confirmed Active, no expiry, and preservation of the three original rules. The temporary six-hour expiry no longer applies. This rule permits connections from any IP to attempt database authentication across this Atlas project; it does not remove database authentication. Keep only disposable demonstration data in this shared public app. Render remains an existing backup.

Amounts use CAD as an implementation assumption. The database is a single shared classroom dataset with no account system; use disposable assignment data when demonstrating a publicly accessible deployment.

## API

| Method | Route | Success |
| --- | --- | --- |
| GET | `/api/health` | 200 when database responds, 503 otherwise |
| GET | `/api/categories` | 200, category list |
| GET | `/api/expenses` | 200, `{ "expenses": [...] }` |
| POST | `/api/expenses` | 201, `{ "expense": {...} }` |
| PUT | `/api/expenses/:id` | 200, updated expense |
| DELETE | `/api/expenses/:id` | 204, no response body |

POST and PUT accept JSON such as:

```json
{ "category": "Food & Drink", "amount": 12.50, "date": "2026-11-26" }
```

Validation failures return 400; unknown records return 404; unavailable database access returns 503. Unexpected fields, including client-supplied `_id`, are rejected. Currency is stored using MongoDB Decimal128 and displayed using integer-cent arithmetic to avoid normal binary decimal rounding in totals. Dates are calendar strings (`YYYY-MM-DD`), avoiding timezone shifts.

## Test

```sh
npm test
npm run test:integration
```

Integration tests launch a temporary **real local MongoDB process** using `mongodb-memory-server`; the first run may download a MongoDB binary. They do not connect to Atlas, use production credentials or alter your Atlas collection. See the development log for results and remaining checks.

## Status

28 November 2026: the deployed Netlify backend passed health and full live HTTPS CRUD checks against Atlas. One disposable record was created, read, edited and removed; all seven pre-existing records remained unchanged. Health responded in 817 ms and subsequent reads in 89-213 ms in this sample; this is not a cold-start benchmark. The frontend is configured to prefer Netlify with a safe read fallback to Render. Eleven validation/client tests pass, including tests ensuring writes never retry and local development never falls back to production. See the development log for deployment evidence and the current Atlas network policy above. A later read-only check after the permanent rule was saved returned health 200 and loaded the current eight records successfully.
