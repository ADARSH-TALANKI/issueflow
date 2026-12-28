# IssueFlow

IssueFlow is a small issue tracker for a developer or QA team running a local demo. It answers three questions during triage. What is still broken? Who is working on it? What changed the last time it was resolved?

![IssueFlow board with four status columns and sample issues](docs/board.png)

## What you can do

- Create, edit and delete issues with a title, reproduction notes, project, priority and assignee.
- Move a card across Open, In progress, Resolved and Closed. On a phone or with a keyboard, open the card and use the status field.
- Record how an issue was resolved. Reopening clears the current resolution and retains the earlier note in history.
- Use the board, list or activity feed. Search by title, issue key, assignee, description or resolution notes. Filter by project, priority and assignee. Sort by recent updates or priority.
- Detect stale edits or deletes when two tabs work on the same issue.

![Issue editor with resolution history](docs/history.png)

## Local setup

Use Node.js 22.12+ (22.x) or Node.js 24 LTS with npm. Run all commands in the folder containing package.json.

```sh
npm ci
npm run seed
npm run dev
```

Open **http://127.0.0.1:4000**. This one process serves both React and the Express API. Stop it with Ctrl+C. Vite refreshes frontend changes during development. Restart the process for server changes.

The optional seed command loads 12 fictitious issues only when the collection is empty. Run it before starting the app. It will skip any nonempty collection.

### MongoDB options

- **Default local setup**. Leave MONGODB_URI unset. On the first run, mongodb-memory-server-core downloads a real MongoDB 7.0.24 server binary and starts it on a temporary loopback port. The application uses the WiredTiger storage engine with a persistent folder at `.data/db`. MongoDB shuts down when the app exits. Data survives restarts. Allow time and internet access for the first download.
- **Existing local server or Atlas**. Copy `.env.example` to `.env` in the repository root, and set `MONGODB_URI=mongodb://127.0.0.1:27017/issueflow` for a running local service, or use your own Atlas URI with a database name. Set this before seeding. Only use a dedicated development database. Never commit .env, passwords or the data directory.

For a production-style local preview, stop the development server, run `npm run build`, then `npm start`. This serves compiled files from client/dist on the same port. Install development dependencies for the local MongoDB launcher and tests.

### Troubleshooting

- A first-run MongoDB download can fail on a restricted network. Set MONGODB_URI to a reachable MongoDB installation instead. For tests, use the MONGOMS_SYSTEM_BINARY environment variable to point to a compatible mongod executable if needed.
- If the database folder is locked, stop any other running IssueFlow process. Run one instance per folder. Do not delete database files to unlock it.
- Change PORT in .env if 4000 is occupied. The browser and API use the same origin.
- If edits produce a conflict, close the editor and use the refresh button before applying the change again.

## Architecture

| Layer | Location | Responsibility |
| --- | --- | --- |
| React + Vite | client/src/App.jsx, Board.jsx, IssueDialog.jsx | Board state, filters, rendering, forms and user feedback |
| HTTP client | client/src/api.js | JSON requests, version fields and API errors |
| Express 5 | server/app.js, server/controllers/issues.js | Routing, HTTP status codes and centralized error handling |
| Business logic | server/services/issues.js | Zod input validation, resolution rules, change history and version checks |
| Storage | server/repositories/issues.js, server/models/Issue.js | Mongoose queries, schema and concurrency handling |
| Configuration | server/start.js, server/db.js, shared/options.js | Server startup, MongoDB connection and shared workflow options |

Each issue stores its own history. Updating an issue and recording its change takes one document write. On PATCH the client sends the version it read. A preliminary comparison catches stale edits. Mongoose optimistic concurrency protects the interval between reading and saving. DELETE includes the version in the database filter as well. A conflict returns HTTP 409.

## API

| Method and path | Input | Success |
| --- | --- | --- |
| GET /api/health | None | 200 when connected |
| GET /api/issues | None | 200 with newest updates first |
| GET /api/issues/:id | MongoDB document ID | 200 with issue and history |
| POST /api/issues | JSON with at least a title | 201 |
| PATCH /api/issues/:id | JSON with version and changed fields | 200 |
| DELETE /api/issues/:id | JSON with version | 204 |

The title must contain 3–120 characters after trimming. A resolved or closed issue needs a nonblank resolution. Invalid input returns 400, a missing issue returns 404, and oversized JSON returns 413. The API uses the MongoDB _id in URLs. The IF- key is a display identifier.

## Verification

Run `npm test` to launch the Node test runner and Supertest against a separate temporary MongoDB database. The test process ignores the application's MONGODB_URI and removes only test records. Coverage includes database writes, bad input, unknown IDs, resolution rules, reopening, concurrent edits and deletion.

For a manual end-to-end check, create an issue, refresh, drag it to Resolved and try saving without a note. Enter a note, save, reopen and inspect history. In a second tab, load the same issue. Edit the first tab and attempt to overwrite that edit from the old tab. Verify the conflict, refresh and confirm the saved value. Search and delete the test issue.

## Development tools and verification

A coding assistant helped prepare the initial MERN implementation.
I subsequently used the Code0 VS Code extension to understand,
enhance and test the application.

| Code0 task | How Code0 helped | Independent verification | Outcome |
| --- | --- | --- | --- |
| Architecture investigation | Traced issue creation across React, Express, service, repository and MongoDB layers. | Created an issue through the UI and verified HTTP 201 in Chrome DevTools. | Understood the end-to-end request flow. |
| Search enhancement | Identified the minimal change needed to include resolution notes in search. | Implemented the change and compared search results before and after, including uppercase queries. | Resolution notes became searchable. |
| Integration testing | Added a regression test for whitespace-only title updates. | Reviewed the Git diff and independently executed the test suite. | All 10 integration tests passed. |
| Concurrency handling | Explained version checks, optimistic concurrency and atomic deletion. | Tested conflicting edits in two browser tabs and reviewed passing concurrency integration tests. | Stale edits were rejected without silently overwriting newer data. |

Code0's restricted execution environment prevented the integration
test from running directly inside the extension. I ran the tests
independently in the VS Code terminal instead.
[View development and verification screenshots](docs/evidence/README.md)

## Scope and limitations

This is a local, single-workspace application. Assignees are names, not authenticated accounts. It has no access controls, so keep it on localhost and use sample data. Filters run in the browser and the API returns the entire collection with embedded histories. For a larger dataset, add pagination, server-side filters and a separate history collection. Deleting an issue deletes its history. Other tabs refresh on demand.
