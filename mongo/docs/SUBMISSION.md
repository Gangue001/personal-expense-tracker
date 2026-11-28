# Netlify migration status - 28 November 2026

Migration code and isolated local tests are complete. Netlify environment configuration and cloud deployment are pending; the earlier verification evidence below describes the Render deployment.

# DESN31927 Project 2 — Personal Expense Tracker

## Links

| Deliverable | URL |
| --- | --- |
| Website / frontend | https://thunderous-cupcake-17b4f3.netlify.app/ |
| Backend / Express API | https://personal-expense-tracker-khbl.onrender.com |
| Backend health | https://personal-expense-tracker-khbl.onrender.com/api/health |
| GitHub source | https://github.com/Gangue001/personal-expense-tracker |

## Implemented scope

Three required fields: category, amount and date. MongoDB's Node driver automatically generates _id. HTML/CSS/JavaScript frontend, Node.js + Express backend, MongoDB Atlas persistence. Add, view, edit and delete expenses using POST/GET/PUT/DELETE. All-time total spending, selected-month spending and a monthly category-percentage donut. The all-time category bars are labelled separately. Database credentials remain in backend environment variables, never frontend code or committed source.

## Verification on 26 November 2026

- Input validation unit tests and isolated real MongoDB integration tests passed during implementation.
- Local Atlas authentication, ping and collection read passed; local Express startup and API health/read requests passed.
- The user reported local expense verification complete.
- Render deployment succeeded, and the confirmed HTTPS backend health/read requests passed.
- CORS and POST/PUT/DELETE preflight passed for the exact Netlify origin.
- Netlify-served config.js was verified to reference the deployed API.
- Live HTTPS POST, independent GET, PUT, independent GET, DELETE and cleanup checks passed using one disposable test record. Existing records were not modified.
- Browser inspection of the actual Netlify site confirmed loaded records, an enabled form, exactly two overview cards, data-based totals and a monthly percentage donut, with no API error.
- Independent Compass inspection was not observed by the agent. The separate Compass evidence should be supplied by the student if required.

## Assignment process material

- DESIGN.md: brief-based Research & Ideation rationale, UML, feature specification, schema and system map. Full original design documents were not available in the referenced conversation; reconcile this implementation reference with those original documents before submission.
- DEVELOPMENT_LOG.md: actual build steps, test evidence, deployment problems and their resolution.
- DEPLOYMENT.md: deployment settings, environment variable names and verification steps.

Render Free can take about a minute to wake after inactivity. Initial GET loading allows 75 seconds; mutations retain a 15-second timeout. The application uses a shared classroom collection and does not implement user accounts. Use disposable course demonstration data on the public site.
