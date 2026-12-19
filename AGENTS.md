# Repository Guidelines

## Project Structure & Module Organization

This repository is a small Node.js/Express point-of-sale and customer credit ledger app. `server.js` mounts the API routers and serves the browser app. HTTP handlers live in `routes/`; business logic is in `lib/` (pricing, tax, inventory, orders, coupons, ledger, reports, invoices, dates, and JSON storage). `config.js` holds shop, tax, coupon, and inventory settings. The browser UI is in `public/` (`index.html`, `js/app.js`, `css/style.css`). `data/db.json` is the application’s persisted sample data. No test directory or build output is present.

## Build, Test, and Development Commands

- `npm start` — starts the Express app at the configured port (defaults to 3000) and serves the UI.
- `npm test` — currently a placeholder that exits with “no test specified”; do not treat it as a passing test suite.

There is no build or lint command defined in `package.json`. Dependencies are declared there; follow the project’s package-management process before installing or updating them.

## Coding Style & Naming Conventions

Match the existing CommonJS JavaScript style: single quotes, semicolons, `var`, and two-space indentation. Use lowercase file names with concise module names (for example, `pricing.js`); exported helpers use descriptive camelCase names. Keep HTTP request/response handling in `routes/` and reusable business rules in `lib/`. Preserve the existing JSON data shape when changing persistence code. No formatter or linter configuration is present.

## Testing Guidelines

No test framework, test files, or coverage requirement is configured. For behavior changes, add focused automated tests if introducing a test framework is approved, and document how to run them. At minimum, review affected flows and compare checkout calculations with invoice and GST reconciliation behavior.

## Commits and Pull Requests

Git history is not available in this checkout, so no existing commit-message convention could be confirmed. Use a short imperative commit subject, such as `Fix stock release on cancelled orders`. Pull requests should explain the user-visible change, list affected modules, include verification steps, and add screenshots for browser UI changes. Call out changes to `config.js` or `data/db.json` clearly.

## Security and Data Handling

Do not commit credentials or real customer data. Treat `data/db.json` as persistent application data; avoid resetting or replacing it casually. Keep secrets out of source-controlled configuration and review escaping and validation when displaying request or stored values.
