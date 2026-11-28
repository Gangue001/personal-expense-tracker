# Connection and deployment guide

## Netlify backend migration - 28 November 2026

Status: Netlify function deployed, Atlas health and live HTTPS CRUD verified. The frontend now prefers the same-site API, with GET-only fallback to the existing Render backend. No write request is retried automatically. The historical Render instructions below remain as backup/reference documentation.

1. In the existing Netlify project `thunderous-cupcake-17b4f3`, add `MONGODB_URI` privately and `MONGODB_DB=personal_expense_tracker`. Make the variables available to Functions in Production (also Deploy Previews if testing a preview). Never commit `.env` or include the URI in frontend files.
2. Deploy the migration commit from GitHub. Root `netlify.toml` sets base `mongo`, publish `frontend`, functions `netlify/functions`, and build command `npm run build`. Dependency installation is performed by Netlify from `mongo/package-lock.json`; `NODE_ENV=production` and `NPM_FLAGS=--omit=dev --ignore-scripts` omit test tools and their MongoDB binary download. No Express start command is used for Functions.
3. The `/api/*` rewrite routes requests to `api.mjs`, which loads the existing Express routes. MongoDB connections and initialization are cached per warm instance. Failed initialization can be retried by the next request.
4. Atlas must permit connections from the Netlify function environment. Do not replace existing Atlas network rules or broaden them without reviewing the actual required change. If Atlas refuses access, confirm the current access list and hosting network options.
5. Check `https://thunderous-cupcake-17b4f3.netlify.app/api/health`, then perform disposable-record CRUD and compare saved data/statistics. Confirm `/config.js` has an empty API base and requests use the Netlify origin.
6. Observed verification sample: health 817 ms; GET reads 89-213 ms; POST 174 ms; PUT 96 ms; DELETE 97 ms. These timings describe this test run, not guaranteed response times or a controlled cold-start comparison. Render remains the existing fallback service.

The user explicitly approved permanent `0.0.0.0/0` access for the public demonstration and saved the change on 28 November 2026. A read-only Atlas check confirmed Active with no expiry (`deleteAfterDate` empty); all three original rules remain. Any IP may attempt authenticated access to clusters in this Atlas project, so retain private credentials and use only disposable demonstration data. This removes the temporary-rule expiry, not platform quotas or possible startup latency. Subsequent read-only HTTPS checks passed: health 200 in 1579 ms and GET expenses 200 in 103 ms, returning eight current records. No records were written in this follow-up. Failed GET requests can still use Render, and writes then use the host that successfully loaded the records. Refresh retries the primary first. Local development has no production fallback.

Local verification uses `npm test` and `npm run test:integration`. The new integration suite invokes the actual Netlify handler against an isolated real MongoDB process; it tests initialization recovery, concurrent initial requests, connection reuse, public/direct function paths, persisted CRUD, base64 JSON, input errors and private-file isolation.


**Current state (26 November 2026): GitHub source, Netlify frontend and Render backend are deployed. The confirmed backend URL is https://personal-expense-tracker-khbl.onrender.com. Agent checks of /api/health, GET /api/expenses and the Netlify origin CORS preflight passed. The user reported local expense verification complete. The frontend API origin is configured and the live Netlify dashboard was verified in the browser: records loaded, the form was enabled, totals and monthly category share displayed correctly, and no API error was present. Live HTTPS POST/GET/PUT/DELETE checks passed using one disposable test record, which was cleaned up without modifying pre-existing data.**

GitHub: https://github.com/Gangue001/personal-expense-tracker

Frontend: https://thunderous-cupcake-17b4f3.netlify.app/

## Current deployment settings for this repository

The GitHub repository contains the application in `mongo/`, so Render's Root Directory must be `mongo`. The repository root includes `render.yaml` with a Free Node.js Web Service definition, Node 24.22.1, health check `/api/health`, `npm ci --omit=dev --ignore-scripts`, and `npm start`. The database URI is marked `sync: false`; no secret value is included in source.

For manual service creation, use New → Web Service, connect the repository, select branch `main`, set Root Directory to `mongo`, choose Node and the Free instance type, and enter the same build/start commands. Set these service environment variables:

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Paste the complete working URI privately from local `mongo/backend/.env` |
| `MONGODB_DB` | `personal_expense_tracker` |
| `FRONTEND_ORIGIN` | `https://thunderous-cupcake-17b4f3.netlify.app` |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `24.22.1` |

Do not upload the real `.env` file or copy its URI into GitHub, frontend code, chat messages, or screenshots. Render supplies `PORT`; do not copy the local `PORT=3000` setting.

After creating the service, use Render's Connect → Outbound tab to obtain its actual outbound IP ranges. Add those specific ranges to the Atlas project's IP access list. Local IP access alone does not permit Render to connect. See [Render outbound IP documentation](https://render.com/docs/outbound-ip-addresses). If the initial deployment fails before this network setup is complete, configure the ranges and retry.

After deployment reports success, verify the actual HTTPS backend origin at `/api/health` and `/api/expenses`. Then replace the empty `window.EXPENSE_API_BASE` in `mongo/frontend/config.js` with that verified HTTPS origin (without a trailing slash), commit/push, and wait for Netlify to redeploy. Do not put a guessed backend URL in the frontend.

Render Free services currently sleep after 15 minutes of inactivity and can take about a minute to wake. When demonstrating after a long idle period, open the backend health URL first and wait for an OK response before using Refresh in the frontend. See [Render Free documentation](https://render.com/docs/free).

The historical setup guide below remains useful; its pending items describe the original checklist. Use this current-state section for the actual completed status.

## 1. Connect MongoDB Atlas

1. In your Atlas project, select the intended cluster and obtain its Node.js driver connection string.
2. Configure a database user with access to the assignment database. Allow the local computer's IP for development and the backend host's documented outbound addresses for deployment.
3. Copy `backend/.env.example` to `backend/.env`. Insert the real URI locally, encoding special characters in the username/password if needed. Never paste the real URI into the frontend or commit it.
4. Set `MONGODB_DB=personal_expense_tracker`, start the app and verify `/api/health` returns `{ "status": "ok" }`.
5. Add an expense in the website. A successful insert creates the `expenses` collection if it does not exist.

Official reference: [MongoDB Node.js connection guide](https://www.mongodb.com/docs/drivers/node/current/connect/).

## 2. Verify independently with Compass

Compass is installed on the local computer. The user reported verification complete; independent Compass inspection was not observed by the agent.

1. Open MongoDB Compass and connect to the **same Atlas cluster**, using the connection details locally.
2. Open `personal_expense_tracker` → `expenses`, then refresh documents.
3. Match a website entry's category, amount and date to its document. Record the automatically generated ObjectId.
4. Edit the entry in the website; refresh Compass and verify the new values under the same `_id`.
5. Delete a disposable test entry in the website; refresh Compass and confirm it is gone.
6. Capture assignment screenshots without the connection URI, password or account details.

Official reference: [Connect Compass to MongoDB](https://www.mongodb.com/docs/compass/connect/).

## 3. Upload source to GitHub

Use a repository belonging to your own GitHub account. The existing remote is Gangue001/personal-expense-tracker; source and deployment configuration have been pushed. The steps below document the setup workflow.

1. Create an empty GitHub repository, choosing visibility suitable for your course submission.
2. Initialize this project as a local repository if needed. Review the staged files before committing.
3. Ensure `backend/.env` and `node_modules/` are ignored. Include `.env.example`, all source, tests, docs and `package-lock.json`.
4. Add the new repository as `origin`, commit and push the project.
5. Save its actual URL in the submission record only after verifying it opens and contains the source.

Example commands, after replacing the uppercase URL with your actual remote:

```sh
git init -b main
git add .
git status
git commit -m "Build personal expense tracker with Express and MongoDB"
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Official reference: [Adding locally hosted code to GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).

## 4. Deploy frontend and backend together

The smallest deployment uses one Node.js web service: Express serves `frontend/` and `/api/` on the same origin. Render is one compatible option; the current Render backend is deployed at the URL above.

| Setting | Value |
| --- | --- |
| Runtime | Node.js 22 or newer |
| Root directory | This project directory in the repository |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Environment | `MONGODB_URI`, `MONGODB_DB`, `NODE_ENV=production` |
| Port | Provided by the host through `PORT` |

Keep `frontend/config.js` at its default empty base URL. Configure Atlas access for the host's outbound addresses. Check the host's current plan and pricing before provisioning; no service or payment has been initiated.

Official reference: [Deploy a Node Express App on Render](https://render.com/docs/deploy-node-express-app).

## 5. Optional separate frontend deployment

If the course requires two separate URLs, deploy `frontend/` as a static directory and the Node application as the backend. Set `window.EXPENSE_API_BASE` in `frontend/config.js` to the backend HTTPS origin, and set the backend `FRONTEND_ORIGIN` to the exact frontend HTTPS origin without a trailing slash. Redeploy after changing either. Do not put Atlas credentials in static hosting environment values that get embedded into browser code.

## 6. Final live acceptance checks

- Website loads over HTTPS; `/api/health` reports OK.
- Add a disposable entry, refresh the page, and verify persistence in Atlas and Compass.
- Edit it; confirm the same `_id`, changed values and recalculated statistics.
- Add a second category and verify totals and category percentages manually.
- Confirm cancelled deletion preserves the entry, then confirm deletion removes it.
- Test required fields, a zero/negative amount, invalid API requests and a narrow mobile viewport.
- Verify source contains no real `.env`, URI or credentials.
- Record actual frontend/backend/GitHub URLs and screenshots in the submission.

This assignment implementation uses one shared collection and does not implement authentication. Use disposable class demo records on a public endpoint. Account separation is outside the requested scope.

## Submission links

| Item | Status / URL |
| --- | --- |
| GitHub source | https://github.com/Gangue001/personal-expense-tracker |
| Live frontend | https://thunderous-cupcake-17b4f3.netlify.app/ |
| Live backend | https://personal-expense-tracker-khbl.onrender.com |
| Atlas persistence check | Health/read access verified by agent; local record verification reported complete by user |
| Independent Compass check | Not independently observed by agent |
