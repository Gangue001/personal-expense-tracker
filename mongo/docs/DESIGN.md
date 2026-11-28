# Design and implementation reference

## Source continuity

The referenced conversation was “周四12-6 project2”. Its retrieved assistant messages contained content-reference markers rather than the full Research & Ideation, UML, Feature Specification, Database Schema and System Map. No attachments were available in the returned conversation. The notes below document the implementation derived from the user's explicit brief; they are **not a recovered or approved copy of the original design documents**. Reconcile them with those documents when supplied.

## Research & Ideation — brief-based rationale

Problem: small everyday purchases are easy to forget, making overall spending difficult to understand. Intended user: someone who wants a simple record of personal expenses. Main task: record a category, amount and date, then review totals and category distribution. No user interviews, surveys or external usability research have been performed in this session.

Design choices: a single dashboard keeps input, records and feedback together. Green accents and restrained cards separate the summary from individual records. An empty state prompts the first entry. Failed requests show a visible message instead of fabricated values. No login, bank integration, budgets, forecasting, recurring payments or unrelated features were added.

Implementation assumptions needing comparison with the original specification: English interface; CAD display; categories Food & Drink, Transport, Shopping, Bills, Entertainment, Health and Other; date-only strings; Decimal128 amounts; one shared collection; summary statistics computed in the browser from API records.

## Feature specification

| Feature | Behavior / acceptance criterion |
| --- | --- |
| Add | Three required fields; POST success creates a row with generated `_id` |
| View | GET loads saved records sorted by date, newest first |
| Edit | Existing values fill the same form; PUT keeps `_id` and updates fields |
| Delete | Confirmation precedes DELETE; cancelled deletion leaves data intact |
| Total | Sum of amounts across loaded records, using integer cents |
| Category breakdown | Each category sum and its percentage of overall total |
| Monthly spending | Month selector defaults to the current month; total and donut include only dates in the selected month |
| Monthly category share | Donut segments and legend show each category amount divided by the selected-month total; no records produces an empty state |
| Validation | Valid category, positive amount ≤ 1,000,000, ≤ two decimal places, real date from 1900 onwards |
| Failure handling | Failed mutations keep entered values and do not show success; unavailable loads show a message |
| Responsive access | Labels, keyboard focus, status announcements and narrow-screen layout |

## UML use cases

```mermaid
flowchart LR
  U[User] --> A([Add an expense])
  U --> V([View expenses])
  U --> E([Edit an expense])
  U --> D([Delete an expense])
  U --> S([Review totals and categories])
  A --> X([Validate fields])
  E --> X
  D --> C([Confirm deletion])
```

## UML class model

```mermaid
classDiagram
  class Expense {
    ObjectId _id
    String category
    Decimal128 amount
    String date
  }
  class BrowserApp {
    loadExpenses()
    startEdit(expense)
    render()
    resetForm()
  }
  class ExpressAPI {
    GET_expenses()
    POST_expense()
    PUT_expense(id)
    DELETE_expense(id)
  }
  BrowserApp --> ExpressAPI : HTTP JSON
  ExpressAPI --> Expense : stores in MongoDB
```

## UML sequence — adding an expense

```mermaid
sequenceDiagram
  actor User
  participant Browser as HTML/CSS/JavaScript
  participant API as Node.js + Express
  participant DB as MongoDB Atlas
  User->>Browser: Enter category, amount and date
  Browser->>Browser: Check form validity
  Browser->>API: POST /api/expenses (JSON)
  API->>API: Validate input, convert amount to Decimal128
  API->>DB: insertOne(document), driver generates _id
  DB-->>API: Acknowledge write
  API-->>Browser: 201 + saved record
  Browser->>Browser: Add confirmed record, recalculate totals
  Browser-->>User: Updated list and statistics
```

Invalid input produces 400 without a database write. Database failure produces a safe error message; the form retains the user's input. GET, PUT and DELETE follow the same browser → Express → Atlas → browser path.

## Database schema

Database: `personal_expense_tracker`. Collection: `expenses`.

| Field | Stored BSON type | Required | Rule |
| --- | --- | --- | --- |
| `_id` | ObjectId | Generated | Created by MongoDB driver, immutable through this API |
| `category` | String | Yes | One of the seven supported categories |
| `amount` | Decimal128 | Yes | Positive, at most two fractional digits, up to 1,000,000 |
| `date` | String | Yes | Real calendar date in `YYYY-MM-DD` format, year ≥ 1900 |

An index on `date` supports ordering. The API enforces validation; collection-level validators have not been configured. Direct Compass edits must respect these types. The JSON response converts Decimal128 to a number for display; cent arithmetic is applied before summing.

## System map

```mermaid
flowchart LR
  U[User] --> F[Browser: HTML / CSS / JavaScript]
  F <-->|HTTP JSON: POST GET PUT DELETE| B[Node.js + Express API: Netlify Function]
  ENV[Backend environment variables] --> B
  B <-->|MongoDB Node driver| A[(MongoDB Atlas: expenses)]
  C[MongoDB Compass: independent inspection] <-->|Database connection| A
  G[GitHub: source code] --> H[Netlify hosting]
  H --> F
  H --> B
```

Compass is a separate inspection client. It is not part of the request path between the website and Atlas. Database credentials stay on the backend; frontend deployment only needs the public API base URL if hosted separately.

Netlify migration (28 November 2026): `/api/*` is handled by an Express-backed Netlify Function. The frontend and API share an origin; Atlas and the record schema are unchanged. The deployed Netlify API passed live CRUD verification on 28 November 2026. The frontend prefers it and may use the existing Render API after a failed GET; writes are never replayed automatically. For long-term public demonstration, the user approved and saved a non-expiring Atlas `0.0.0.0/0` rule on 28 November 2026. Read-only verification confirmed Active without an expiry and preserved all three original rules. Database authentication remains required; the public app has no user isolation and is intended for disposable demonstration data.
