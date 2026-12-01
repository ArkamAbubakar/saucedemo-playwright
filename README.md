# Sauce Demo: Playwright + TypeScript test automation

Automated tests for the [Sauce Demo (Swag Labs)](https://www.saucedemo.com) web store, written with
Playwright Test and TypeScript.

- Test design (scope, strategy, rationale, 43 test cases, defect list): [docs/TEST_PLAN.md](docs/TEST_PLAN.md)
- Results of a real run against the live site: [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md)

## What is covered

Sauce Demo has no REST API and no database, so the "API" and "data" layers are tested where they
really exist: the HTTP traffic and the browser storage.

| Layer | Spec file | Tests |
|---|---|---|
| UI: login and access control | `auth.spec.ts` | 12 |
| UI: product catalog | `inventory.spec.ts` | 6 |
| UI: cart | `cart.spec.ts` | 4 |
| UI: checkout and totals | `checkout.spec.ts` | 10 |
| UI: bugs of the special users | `defects.spec.ts` | 6 |
| Data: cookie and localStorage cart | `storage.spec.ts` | 5 |
| HTTP: status codes, content types, failing requests | `network.spec.ts` | 4 |
| Security: session cookie | `security.spec.ts` | 2 |
| Accessibility (axe, WCAG 2 A/AA) | `accessibility.spec.ts` | 4 |
| Usability: keyboard and phone screen | `usability.spec.ts` | 3 |
| **Total** | | **56** |

Nine of these tests describe bugs that are still open. They check the correct behaviour and are
marked `test.fail()`, so they show as passed while the bug exists and turn red when somebody fixes it
(explained in section 3.3 of the test plan).

## How to run

```bash
npm ci
npx playwright install chromium
npm test                  # everything
npm run test:smoke        # critical path only
npm run test:headed       # watch the browser, one worker
npm run test:ui           # Playwright UI mode
npm run report            # open the HTML report
npm run test:all-browsers # Chromium, Firefox and WebKit (run `npx playwright install` first)
```

Other environment:

```bash
BASE_URL=https://staging.example.com npm test
```

Settings come from environment variables, see `.env.example`.

## Folder layout

```
docs/                 test plan and test results
src/data/             users, error messages, reference product prices
src/fixtures/test.ts  custom fixtures (page objects, login by cookie)
src/pages/            page objects, one per page, plus the header component
src/utils/price.ts    money maths in cents
tests/                the spec files listed above
.github/workflows/    GitHub Actions pipeline
```

## Main design decisions

- **Page Object Model and fixtures.** The tests read like the written test cases and selectors live
  in one place.
- **`data-test` selectors.** They do not break when styling or wording changes.
- **Login by cookie.** Only the login tests use the real form. The rest set the session cookie
  directly, so they are faster and a login bug cannot fail unrelated tests.
- **Independent expected values.** Totals are calculated from the reference prices in cents. They
  are never read back from the page.
- **Data-driven tests** for invalid logins, form validation, sorting and cart combinations.
- **Traceability.** Every test name starts with its ID from the test plan.
- **Debugging.** Trace, screenshot and video are kept on failure, and there is an HTML report.
- **CI.** A GitHub Actions workflow runs the type check, the smoke tests and the full run. It is set to
  run manually (Actions tab, Run workflow).

## Branches

- `main`: the finished project.
- `video-start`: the starting point for the live-coding video. Two test cases, TC-AUTH-02 and
  TC-CHK-01, are written live on this branch.
