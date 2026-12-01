# Test run results

These are the results of running the suite against the live site, https://www.saucedemo.com, on
my Windows 11 machine (Node 24.13, Playwright 1.65.1), on 25 November 2026.

The GitHub Actions workflow in this repo is set up and can be started by hand, but GitHub does not
start jobs on my account because of a billing lock, so this page is the evidence of a real run. You can reproduce it
with `npm ci`, `npx playwright install chromium` and `npm test`.

## Chromium (the default run)

| | |
|---|---|
| Command | `npm test` |
| Total tests | 56 |
| Result | **56 passed** (about 1.2 minutes) |
| Of which expected failures | 9 (open bugs, see below) |

An "expected failure" is a test for a known bug. It checks the correct behaviour, fails because the
bug is still there, and Playwright counts that as a pass. It turns red when someone fixes the bug.

| Test | Defect |
|---|---|
| TC-DEF-01 each product shows its own image | DEF-01 |
| TC-DEF-02 sorting Z to A works | DEF-02 |
| TC-DEF-03 checkout form keeps the typed last name | DEF-03 |
| TC-DEF-04 order can be finished | DEF-04 |
| TC-DEF-05 catalog prices match the reference catalog | DEF-05 |
| TC-DEF-06 products render within 3000 ms of login | DEF-06 |
| TC-CHK-05 checkout with an empty cart is blocked | DEF-07 |
| TC-SEC-01 session cookie is HttpOnly and Secure | DEF-08 |
| TC-NET-04 app routes answer with a success status | DEF-09 |

## Results by area

| Area | Spec file | Tests | Passed |
|---|---|---|---|
| Authentication | `auth.spec.ts` | 12 | 12 |
| Product catalog | `inventory.spec.ts` | 6 | 6 |
| Cart | `cart.spec.ts` | 4 | 4 |
| Checkout | `checkout.spec.ts` | 10 | 10 (1 expected failure) |
| Special users | `defects.spec.ts` | 6 | 6 (6 expected failures) |
| Client-side data | `storage.spec.ts` | 5 | 5 |
| HTTP layer | `network.spec.ts` | 4 | 4 (1 expected failure) |
| Session security | `security.spec.ts` | 2 | 2 (1 expected failure) |
| Accessibility | `accessibility.spec.ts` | 4 | 4 |
| Usability | `usability.spec.ts` | 3 | 3 |
| **Total** | | **56** | **56** |

## Firefox and WebKit

I ran the full suite on both extra browsers (`ALL_BROWSERS=true`, 112 test runs).

- First run: 104 passed, 8 timed out at the 30 second limit. The pages were slow to load under
  parallel load. None of them were wrong results.
- Fix: the test timeout is now 60 seconds for all browsers, and local runs use 4 parallel workers instead of one per CPU core (both in `playwright.config.ts`). Running too many tests at once against the public site was the real cause.
- Second run of only those 8 tests: all 8 passed.

I did not run the full cross-browser suite again from start to finish after that change.

## Other checks

- `npm run typecheck` (TypeScript): no errors.
- Accessibility scan (axe, WCAG 2 A and AA): no violations on the login, product, cart and checkout pages.
- Live-coding tests (TC-AUTH-02 and TC-CHK-01), written on the `video-start` branch exactly as in
  the test plan: 6 of 6 passed.
