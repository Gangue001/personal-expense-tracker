# Development record — 26 November 2026

## 1. Check the starting point

Read the referenced ChatGPT conversation. Its design explanations were unavailable as full text (only reference markers), so the user brief was used as the implementation baseline. Searched accessible Codex work folders for an existing tracker, then inspected the user-designated `/Users/harley/Desktop/mongo/`. That directory was empty. No existing tracker files were modified.

## 2. Establish the structure

Created separate `frontend/`, `backend/src/`, `backend/test/` and `docs/` folders. Used plain HTML, CSS and browser JavaScript for the interface, Express for HTTP routes and the official MongoDB Node.js driver for database operations. Created a backend environment template and ignored real `.env` files and installed dependencies.

Why: the separation makes the browser → API → database flow easy to explain and permits either combined or separate frontend/backend deployment.

## 3. Build the interface

Created an English “everyday” dashboard with the three required inputs, summary cards, category breakdown and a record table. Added edit mode, cancel editing, a delete confirmation dialog, loading/error messages and a real empty state. The frontend uses POST/GET/PUT/DELETE requests; it does not save expenses in localStorage or insert demonstration records into a user's database.

Why: the form records daily spending while the summary explains how those entries add up. Statistics derive from API-returned expense amounts, with integer cents used for addition.

## 4. Build persistence and validation

Implemented the four CRUD routes, generated ObjectIds, Decimal128 currency, date validation, safe errors, an index on date, health checks and exact-origin CORS for optional separate hosting. No actual Atlas URI was available. Without one, the server provides an honest preview state with API status 503.

Why: credentials belong to the server; invalid input should be rejected even if browser validation is bypassed.

## 5. Tests actually executed

| Check | Result | Evidence / limit |
| --- | --- | --- |
| Unit validation tests | PASS — 2 tests | Required fields, unknown fields, amount precision/range, categories, leap dates and invalid dates |
| HTTP integration tests | PASS — 2 tests | One comprehensive CRUD test against a temporary real local MongoDB, plus unconfigured API behavior |
| Database types | PASS | Integration test confirmed ObjectId generation and Decimal128 storage |
| CRUD persistence | PASS locally | Insert, independent GET, update, independent GET, delete, 404 for missing records |
| Request edge cases | PASS | Malformed JSON, invalid IDs, client-supplied `_id`, invalid dates/amounts, configured CORS, source-file isolation |
| Browser add | PASS | Added Food & Drink 12.50 and Transport 7.50 to an isolated temporary test database; total became 20.00 |
| Browser edit + refresh | PASS | Changed Food & Drink to 15.00, reloaded page; total stayed 22.50 and changed record persisted |
| Browser cancel delete | PASS | Selected Keep expense; Transport record and total remained |
| Browser confirm delete | PASS | Removed temporary Transport record; total became 15.00, count 1 and Food & Drink share 100% |
| Responsive layout | PASS at checked width | Found grid overflow at 390px, fixed child minimum widths, then confirmed page width 390px equals viewport 390px; record table scrolls within its own container |
| Desktop layout | Visually checked | Header, summary, form, breakdown and record layout reviewed in browser |
| Atlas cloud connection | NOT TESTED | User connection credentials not configured |
| Compass inspection | NOT TESTED | App installed; no user cluster connection was opened |
| GitHub upload / hosting | NOT COMPLETED | Instructions prepared; no remote or deployment URL created |

Initial dependency installation failed due restricted DNS. Installation succeeded after approved network access. Initial integration tests were blocked by restricted local ports; the approved rerun passed against real local MongoDB. These initial environment failures were not counted as passing tests.

The temporary UI database was separate from Atlas and contained only test records created in this session. Its contents are discarded on shutdown. A successful local test is not evidence that Atlas, Compass or deployment has succeeded.

## 6. Next assignment evidence to collect

1. Compare this implementation reference with the original Research & Ideation, UML, Feature Specification, Database Schema and System Map.
2. Configure Atlas privately in `backend/.env` and repeat CRUD with disposable test records.
3. Verify the same records independently in Compass and save screenshots with credentials hidden.
4. Upload source to the user's GitHub repository and deploy the frontend/backend.
5. Repeat the live acceptance checks in `DEPLOYMENT.md`, then add the actual URLs and evidence to the submission.

## 7. Requested dashboard revision — 26 November 2026

Removed the decorative slogans, including the coffee/commute/grocery text, and replaced the introduction with the functional title “Expense dashboard”. The overview now contains exactly two cards: Total spending and Monthly spending. Removed the record-count card; the count remains in the table footer. Added a month selector and a dependency-free CSS conic-gradient donut inside the monthly card, with a category legend showing percentages and CAD amounts. All-time category bars remain clearly labelled “All records”. No Atlas configuration or deployment was performed for this revision.

Monthly calculations filter date-only strings by the selected YYYY-MM and sum integer cents. Months with no records show $0.00 and a neutral empty ring; before a successful API load, the amount and chart remain unavailable. The same rendering runs after add/edit/delete, so the selected month's chart updates with the stored records.

Revision verification: JavaScript syntax check passed. A separate local test-only HTTP server supplied fixture records (November Food & Drink 100.00, November Transport 50.00, October Shopping 20.00). Browser checks confirmed an all-time total of 170.00; November total 150.00 with 66.7%/33.3% shares; October total 20.00 with Shopping 100%; December total 0.00 with an empty ring and no legend. DOM inspection confirmed exactly two overview cards. At a 390px mobile viewport, the document width was also 390px with no page overflow. The screenshot uses these clearly identified test fixtures; they are not included in the application or saved to Atlas. A temporary real MongoDB preview was attempted but did not become ready, so the chart revision was verified using isolated fixture API responses instead; it was not an Atlas or database integration test.

## 8. Atlas connection attempt — 26 November 2026

Continued from the GitHub checkout in Downloads/personal-expense-tracker. Added repository-level .gitignore and backend/.env.example, then created a private local backend/.env for user entry. Verified the real .env is ignored by Git. Installed the locked dependencies with npm ci --ignore-scripts. Read-only Atlas connection test reached the service but returned an authentication failure (MongoServerError, code 8000). The connection has not succeeded; username/password or authentication configuration must be corrected before retrying. No expense records were created, updated or deleted. Credentials and the connection URI were not printed or stored in this log. Backend deployment remains pending.

## 9. Atlas retry and backend startup — 26 November 2026

After the user updated the local configuration, Atlas authentication, ping and an expenses collection read succeeded. The Express server started successfully and logged MongoDB connected. No expense records were created, updated or deleted during this connection check. Secrets remain in the ignored backend/.env. This verifies the local backend connection, not a cloud backend deployment; the Netlify frontend still needs a deployed HTTPS API URL.

## 10. Prepare cloud backend deployment — 26 November 2026

The user reported that local verification was completed. The Netlify frontend is already live at https://thunderous-cupcake-17b4f3.netlify.app/ and the GitHub repository is Gangue001/personal-expense-tracker. Prepared a repository-root render.yaml for the existing Express application in mongo/, using a Free Node Web Service, Node 24.22.1, production-only dependency install and the database-aware health endpoint. MONGODB_URI has no value in the deployment file and must be entered privately in Render. FRONTEND_ORIGIN is set to the actual Netlify origin. No cloud backend service has yet been created or verified, and frontend/config.js remains unchanged until an actual API origin is available.

## 11. Wire the confirmed cloud API — 26 November 2026

The user provided the exact Render URL https://personal-expense-tracker-khbl.onrender.com after reporting a successful deployment. Read-only HTTPS checks of /api/health and /api/expenses passed. The API returned Access-Control-Allow-Origin for the exact Netlify origin, and OPTIONS preflight allowed GET/POST/PUT/DELETE. Record details were not printed. Updated frontend/config.js to the confirmed HTTPS API origin, with no database credentials in frontend code. Increased GET load timeout to 75 seconds for the documented Render Free idle wake-up delay; mutation requests retain the original 15-second timeout. The longer loading message tells the user it may take a minute. Updated the submission links and status notes. Browser verification follows after the GitHub push and Netlify rollout.

## 12. Live integration verification — 26 November 2026

Pushed frontend integration commit 806b763 to GitHub. A read of the Netlify-served config.js confirmed it contains the exact deployed Render API origin. Live HTTPS CRUD checks passed: POST created a disposable Other expense dated 1900-01-02, GET confirmed persistence, PUT changed its amount while keeping its ID, another GET verified the update, and DELETE removed only that newly created test record. A final GET confirmed cleanup. No pre-existing records were modified.

Opened the actual Netlify website in the browser. Verified records loaded without the previous API error, the form was enabled, exactly two summary cards were present, and the total/month total and monthly category donut displayed values from the connected database. Saved a local screenshot as live-expense-tracker.jpg for review; this screenshot is not included in the public repository. This confirms the browser -> Render Express API -> Atlas path. Independent Compass inspection was not performed by the agent; earlier local verification was reported complete by the user. Secrets remain in backend environment settings and the ignored local .env.

## 13. Monthly donut center revision — 26 November 2026

At the user's request, replaced the fixed 100% center value with the selected month's formatted CAD total and changed its caption to Monthly total. The card headline and donut center use the same monthAmount value; empty months display $0.00. Category percentages remain in the legend. Adjusted center typography for currency values and narrow screens, and included the total in the chart's accessible label.


## 14. Prepare Netlify backend migration - 28 November 2026

User requested moving the backend from Render to Netlify to reduce idle wake-up delays. Added a root netlify.toml, a Netlify serverless-http entry point, and shared MongoDB connection initialization. Reuses a small connection pool per warm function instance, retries failed initialization on later requests, keeps the URI in backend environment variables, and retains the existing local/Render startup option. The frontend uses the same-origin /api endpoint; its loading message no longer assumes a minute-long Render wake-up. No schema, existing Atlas documents or interface layout was changed.

Build syntax checks and both validation tests passed. All three integration tests passed against isolated real local MongoDB processes, including existing Express HTTP CRUD and the new Netlify handler test (initialization failure followed by recovery, concurrent initial requests, reused collection, POST/GET/PUT/DELETE persistence, base64 JSON, invalid input, direct function path and private-file isolation). Initial npm cache and MongoDB binary-cache permission failures were resolved by using workspace-local caches; those failed attempts were not counted as passes.

Netlify browser attachment reported an app/network-policy compatibility error. Native browser navigation was attempted; the environment configuration page could not be reliably inspected. No Netlify CLI authentication was present. User was asked to configure MONGODB_URI and MONGODB_DB privately in the existing project's Functions environment. Deployment and live response-time measurements remain pending; Render is retained.

Netlify's production bundler was also checked locally using @netlify/config and @netlify/zip-it-and-ship-it. It resolved the intended publish/functions directories. An initial CommonJS bundling warning exposed an import.meta path assumption; moved local static-directory resolution to server.js so the function bundle contains only API code. Build and all three integration tests passed again after the correction.

Final bundle smoke check passed: the actual generated Netlify ZIP entry loaded successfully and completed health, POST, GET, PUT and DELETE against a separate temporary MongoDB. The ZIP contains no .env, Git metadata or frontend assets. This is a local bundle test, not evidence of a cloud deployment.


## 15. Publish Netlify migration and investigate Atlas access - 28 November 2026

After the user reported configuring the Netlify environment variables, fast-forwarded main to the tested migration commits and pushed. The public Netlify function deployed and answered on both /api/health and /.netlify/functions/api/health, but returned 503 after about 8-9 seconds while attempting a database connection. The existing Render health endpoint still returned 200 (about 0.51 seconds on this check); a local Atlas connection also failed server selection. These observations indicate a connectivity issue to investigate, not a completed migration or a measured speed improvement.

Added a credential-free health reason (missing configuration, invalid URI format, authentication failure or unreachable database) and safe categorical logs. The handler integration test passed again. Temporarily restored the frontend's working Render API origin while Netlify-to-Atlas access is investigated. No existing Atlas documents or network security rules were changed.


## 16. Verify Netlify with user-added temporary Atlas rule - 28 November 2026

After the user explicitly requested help with a six-hour temporary rule, native browser automation opened the Atlas add-rule route but could not display a usable form (coordinate input reported noWindowsAvailable). No Atlas rule was added by the agent. The user then added the rule and reported Active. A read-only browser check confirmed `0.0.0.0/0`, Active, six hours, and deleteAfterDate 2026-11-28T23:01:34Z (18:01:34 America/Toronto). The three original rules remained present.

The deployed Netlify /api/health returned 200. Full live HTTPS CRUD passed: POST a disposable Other expense dated 1900-01-02 for 0.37 CAD, GET persistence, PUT to 0.38 CAD with unchanged ID, independent GET, DELETE, and a final GET confirming cleanup. The seven original records were compared field-by-field before and after and were unchanged. Timings in this sample: health 817 ms; reads 104, 213, 89 and 95 ms; POST 174 ms; PUT 96 ms; DELETE 97 ms. This measures the observed calls only, not long-idle cold starts. No credentials were printed or committed.

Prepared the frontend switch to same-origin Netlify. Because the approved Atlas rule expires after six hours, retained the existing Render API as a GET-only backup for the public classroom hostname. Each refresh prefers Netlify; a successful read selects the host for subsequent writes. POST, PUT and DELETE are never retried, including after timeouts or invalid response JSON, avoiding duplicate changes after uncertain responses. Local development and preview sites cannot silently use the production backup. Added the client as a plain deferred script and eleven validation/client tests passed. Deployment verification of this frontend switch follows its GitHub push; no permanent Atlas network-access change was made.

Frontend rollout verification completed for commit 8b14946. Fetched the actual deployed HTML, config.js, api-client.js and app.js over HTTPS; script order and the Netlify-first configuration matched the new version. Executed the deployed API client against the live service: it used exactly one Netlify request to load all seven records in 89 ms, with no Render request on the healthy path. A separate read-only simulated primary outage exercised the deployed client against the real Render backup successfully; its CORS preflight allowed the actual Netlify origin and PUT. This verifies deployed assets and network-client behavior, not a new visual browser inspection. The approved temporary Atlas rule expires at 18:01:34 America/Toronto; Render remains necessary as backup unless a lasting connectivity policy is chosen.


## 17. Permanent Atlas access for public demonstration - 28 November 2026

The user selected long-term assignment/portfolio demonstration rather than private personal expense tracking. They explicitly approved converting the six-hour `0.0.0.0/0` rule to a non-expiring rule while preserving the other rules, after being told that any IP could attempt database authentication. Native automation could not open a usable edit form (coordinate input returned noWindowsAvailable); the agent did not save the setting. The user completed the change themselves.

A subsequent read-only Atlas UI check confirmed `0.0.0.0/0` Active, no countdown, and an empty deleteAfterDate in the edit link. All three original network entries remained. Read-only HTTPS checks of the actual Netlify origin passed: `/api/health` returned 200 with status ok in 1579 ms; `/api/expenses` returned 200 with eight current records in 103 ms; deployed `/config.js` still selected the same-site Netlify API. These calls did not create, update or delete records. The eight-record count is the current dataset, not an assertion that the earlier seven-record dataset remained identical.

The temporary-rule expiry no longer applies. Netlify remains primary and Render remains the existing backup; no code change, paid upgrade, new deployment, fresh full CRUD run or new visual dashboard test was needed for this network-policy change. The shared app remains intended only for disposable demonstration data. This setting does not guarantee uptime, eliminate startup latency, or remove platform quotas.
