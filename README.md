# Sauce Demo — Playwright + TypeScript Test Automation

End-to-end test automation for the [Sauce Demo / Swag Labs](https://www.saucedemo.com) e-commerce
web app, built with **Playwright Test** and **TypeScript**.

- 📄 **Test design** (scope, strategy, rationale, 25 test cases, defect log): [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md)
- 🎥 **Live-coding walkthrough plan**: [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md)

## Results at a glance

| Suite | Tests | Result |
|---|---|---|
| Authentication | 12 | ✅ pass |
| Product catalog | 6 | ✅ pass |
| Shopping cart | 4 | ✅ pass |
| Checkout | 10 | ✅ 9 pass + 1 known defect (DEF-07) |
| Defect detection | 6 | ✅ 6 known defects caught (DEF-01…06) |
| **Total** | **38** | **38 / 38 as expected** |

Known-defect tests assert the *correct* behaviour and are marked `test.fail()`. They show as green
while the bug exists and turn red when it gets fixed (see TEST_PLAN §3.3).

## Quick start

```bash
npm ci
npx playwright install chromium
npm test                 # full regression (38 tests)
npm run test:smoke       # critical path only (@smoke)
npm run test:headed      # watch the browser, one worker
npm run test:ui          # Playwright UI mode
npm run report           # open the HTML report
```

Run against another environment, or on all three browser engines:

```bash
BASE_URL=https://staging.example.com npm test
npm run test:all-browsers          # Chromium + Firefox + WebKit
```

Settings are read from environment variables (see `.env.example`): `BASE_URL`, `ALL_BROWSERS`,
`CHROME_PATH`, `VIDEO`.

## Project structure

```
├── docs/
│   ├── TEST_PLAN.md              # test design document (the written test cases)
│   └── VIDEO_SCRIPT.md           # plan for the recorded live-coding session
├── src/
│   ├── data/
│   │   ├── users.ts              # accounts, exact error messages, customer data
│   │   └── products.ts           # reference catalog = test oracle for prices
│   ├── fixtures/test.ts          # custom fixtures: page objects + cookie-based login
│   ├── pages/                    # Page Object Model
│   │   ├── components/HeaderComponent.ts
│   │   ├── BasePage.ts
│   │   ├── LoginPage.ts
│   │   ├── InventoryPage.ts
│   │   ├── ProductDetailPage.ts
│   │   ├── CartPage.ts
│   │   └── CheckoutPages.ts      # info / overview / complete
│   └── utils/price.ts            # integer-cents money math
├── tests/
│   ├── auth.spec.ts              # TC-AUTH-01…06
│   ├── inventory.spec.ts         # TC-INV-01…03
│   ├── cart.spec.ts              # TC-CART-01…04
│   ├── checkout.spec.ts          # TC-CHK-01…06
│   └── defects.spec.ts           # TC-DEF-01…06 (special users)
├── .github/workflows/playwright.yml
└── playwright.config.ts
```

## Key design decisions

- **Page Object Model + fixtures.** Tests read like the written test cases; selectors live in one
  place.
- **`data-test` selectors** through `testIdAttribute`. They are resilient to CSS and copy changes.
- **Login by session injection.** Only `auth.spec.ts` uses the login form. Every other test sets
  the `session-username` cookie directly, which makes them faster and keeps a login bug from failing
  them.
- **Independent oracle.** Expected totals are computed from `products.ts` in integer cents, never
  read back from the UI.
- **Data-driven tests** for negative login, form validation, sorting and cart combinations.
- **Traceability.** Every test title starts with its test-case ID from `TEST_PLAN.md`.
- **Debuggability.** Trace, screenshot and video are kept on failure, with an HTML report.
- **CI-ready.** GitHub Actions runs a typecheck, then smoke, then full regression on push, on pull
  requests and nightly, and uploads the report.
