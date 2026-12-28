# Development and verification evidence

Selected screenshots from the IssueFlow development session in VS Code and Chrome.

## 1. End-to-end issue creation

Code0 traced the application layers from React through Express to MongoDB. I created an issue through the UI and inspected the POST request in Chrome DevTools.

![Code0 architecture investigation](architecture-code0.webp)

![POST /api/issues returns HTTP 201](create-api-201.webp)

## 2. Resolution-note search enhancement

Code0 identified the smallest frontend change. I added the resolution field to the existing search predicate and compared the results.

![Code0 explains the search change](search-code0.webp)

**Before:** searching for idempotency returned no matching issues.

![Search before the change](search-before.webp)

**After:** the uppercase search IDEMPOTENCY returns the resolved issue IF-126, Duplicate webhook deliveries.

![Search after the change](search-after.webp)

## 3. API regression test

Code0 added a test for rejecting a whitespace-only title on PATCH, including a subsequent GET to check that the title and version were unchanged. Code0 could not run the integration suite in its restricted environment, so I reviewed the diff and ran npm test in the normal VS Code terminal. All ten integration tests passed.

![Code0 reports the test contribution and execution limitation](regression-code0.webp)

## 4. Stale edit protection

Code0 examined the service version check, Mongoose optimistic concurrency, version-conditional deletion and HTTP 409 handling. I opened issue IF-127 in separate browser tabs, edited its priority in one tab and attempted a stale update in the other.

![Code0 summarizes concurrency protection](concurrency-code0.webp)

![Editing issue priority to Urgent](concurrency-edit.webp)

![A stale update with Low priority is rejected](concurrency-conflict.webp)

The app displayed the conflict error instead of silently accepting the stale edit. The automated suite also passed the stale edit/delete and simultaneous-update tests.

For the board and resolution-history screenshots, see the [project README](../../README.md).
