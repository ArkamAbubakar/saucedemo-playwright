# Test Design — Sauce Demo (Swag Labs) E-commerce Web App

| | |
|---|---|
| **Application under test** | Sauce Demo / Swag Labs — <https://www.saucedemo.com> |
| **Automation tool** | Playwright Test + TypeScript |
| **Author** | _your name_ |
| **Version** | 1.0 |

---

## 1. Application overview

Swag Labs is a small online store. A shopper logs in, browses a catalog of six products, sorts it,
adds products to a cart, and checks out in three steps (customer information → order overview with
item total, 8 % tax and grand total → confirmation).

The site ships with **six built-in accounts** (password `secret_sauce` for all). Each one models a
different system behaviour, which makes the site well suited to showing both positive tests and real
defect detection:

| Account | Behaviour it models |
|---|---|
| `standard_user` | Healthy baseline |
| `locked_out_user` | Account disabled by the business |
| `problem_user` | Broken images, broken sorting, broken checkout form |
| `performance_glitch_user` | ~5 s delay before the product list renders |
| `error_user` | Sorting raises an error; order cannot be finished |
| `visual_user` | Wrong prices shown in the catalog |

---

## 2. Test case description: scope

### 2.1 Features in scope

| # | Feature | Why it is critical to the business |
|---|---|---|
| F1 | **Authentication**: login, error messages, locked accounts, logout, protected pages | The way into the store. If it breaks, the store makes no sales. It is also a security boundary. |
| F2 | **Product catalog**: listing, product data, sorting, product detail | This is where shoppers find products. Wrong data or prices cause lost sales and possibly legal exposure. |
| F3 | **Shopping cart**: add, remove, badge count, persistence, reset | It holds the shopper's intent to buy. Bugs here lose orders without anyone noticing. |
| F4 | **Checkout**: form validation, price/tax/total calculation, cancel, completion | **Revenue path.** Arithmetic errors mean charging the wrong amount. |
| F5 | **Defect detection with the special user profiles** | Shows the suite can catch real regressions, not only confirm the happy path. |

### 2.2 Out of scope (and why)

- **Payment processing.** The demo has no real payment gateway; the payment info shown is fixed.
- **Third-party links** (Sauce Labs "About" page, social links). They are not owned by this app.
- **Pixel-level visual regression.** Visual snapshots are flaky across OS and font rendering. Visible
  data defects (images, prices) are checked with DOM assertions instead.
- **Load testing.** That needs a different tool (k6 or JMeter). Only a single-user *responsiveness*
  budget is checked here (TC-DEF-06).
- **Accessibility audit.** It would be the next addition (`@axe-core/playwright`); see §6.

---

## 3. Test strategy

### 3.1 Approach

1. **Risk-based prioritisation.** Every case gets a priority from *business impact × likelihood of
   failure*:
   - **P1** = revenue or security (login, cart, checkout totals).
   - **P2** = shopper experience (sorting, persistence).
   - **P3** = convenience (dismissing an error, reset).
2. **Test design techniques**
   - *Equivalence partitioning*: valid and invalid credential classes, filled and empty form fields.
   - *Boundary and edge values*: an empty cart, the badge going from 1 to 0, all six items in the
     cart, unicode and long names.
   - *State transition*: logged out → logged in → logged out; cart badge states.
   - *Data-driven tests*: one test body runs against a table of inputs and expected results, for
     negative login, form validation, sort orders and price combinations.
3. **Levels and types**
   - End-to-end UI functional tests (the main focus).
   - Security and negative tests (protected routes, locked user).
   - Calculation and data-integrity checks (tax and total, catalog prices).
   - A lightweight performance budget (time until products render).
4. **Test suites, using tags**
   - `@smoke` is the critical path (3 tests: login, cart, end-to-end purchase). It runs on every commit in under 15 s.
   - `@regression` is everything. It runs nightly or before a release.
   - `@known-defect` marks tests that reproduce an open bug (see §3.3).

### 3.2 Framework design (tools and patterns)

| Decision | Choice | Reason |
|---|---|---|
| Tool | **Playwright Test** | Auto-waiting cuts flakiness, and it covers Chromium, Firefox and WebKit from one API. Tests run in parallel by default, and the built-in trace viewer, video and screenshots help with debugging. No separate WebDriver to manage. |
| Language | **TypeScript** | Static typing catches broken selectors and page-object APIs at compile time, and gives editor autocompletion. |
| Structure | **Page Object Model** + a header **component object** | Selectors live in one place, so a UI change means editing one file, not every test. |
| Selectors | `data-test` attributes (`getByTestId`) | They are stable test hooks that don't change with CSS or copy edits. |
| Setup | **Custom Playwright fixtures** | Tests receive ready-made page objects. No `beforeEach` boilerplate. |
| Authentication | **Session injection.** The fixture sets the `session-username` cookie directly. | Only the *auth* tests go through the login form. Everything else skips it, which saves about 1 s per test and keeps login bugs from causing failures in unrelated tests. |
| Test data | Typed data modules (`users.ts`, `products.ts`) | A single source of truth. The expected catalog prices act as a reference (oracle) for price-integrity checks. |
| Money | Integer-cents helper (`price.ts`) | Avoids floating-point rounding errors when checking totals. |
| Environment | `BASE_URL` environment variable | The same suite runs against production, staging or a local build. |
| CI | GitHub Actions workflow + HTML report artifact | Shows the suite is ready to run in a pipeline. |

### 3.3 Handling known defects

Tests for the defective user profiles assert the **correct business behaviour**. They are wrapped in
Playwright's `test.fail()` and annotated with a defect ID (DEF-0x):

- While the bug exists, the test fails as expected and shows as passed (green), with the bug linked
  in the report.
- When a developer fixes the bug, the test *unexpectedly passes* and turns red. That tells the team
  to remove the `fail` marker so it becomes a normal regression guard.

This keeps CI green and trustworthy without deleting or `skip`-ping tests. Every defect also stays
visible in the report.

### 3.4 Entry and exit criteria

- **Entry:** the app is reachable at `BASE_URL`, and the test accounts are available.
- **Exit:** all P1 tests pass, there are no unexpected failures, and every known defect is linked to
  a DEF-ID.

---

## 4. Rationale: why these tests, in this order

- **The checkout total (TC-CHK-01, TC-CHK-04) is the top priority.** It is where the business takes
  money. A wrong subtotal or tax harms customers and the company's reputation directly. The tests
  compute the expected total from the reference price list instead of copying the numbers the UI
  shows. That is the only way to catch a calculation bug.
- **Negative login and protected routes (TC-AUTH-02, TC-AUTH-04)** come next. Authentication is a
  security boundary. A locked user getting in, or `/inventory.html` opening without a session, is a
  high-severity issue.
- **Form validation (TC-CHK-02)** protects the order data. Without a name and postal code, an order
  can't be fulfilled.
- **Cart state (TC-CART-0x)** is where bugs lose money without anyone noticing: a badge out of sync
  with the cart leads to abandoned or wrong orders.
- **Sorting and catalog checks (TC-INV-0x)** are P2. They hurt the shopping experience but not
  money or security directly.
- **Special-user tests (TC-DEF-0x)** show that the suite *detects* problems. A suite that only
  passes on the happy path proves little; these tests prove the assertions are strong enough to fail
  when the product is wrong.
- **Checkout with an empty cart (TC-CHK-05)** is a business-logic gap I found while exploring the
  site. The app accepts a $0.00 order. It is written down as a defect instead of being treated as
  "how it works".

---

## 5. Test cases

Legend: **Type**: Pos = positive, Neg = negative, Edge = edge/boundary. **Auto** = automated; ★ =
the cases implemented live in the video.

### F1 — Authentication

| ID | Title | Pri | Type | Preconditions | Steps | Expected result | Auto |
|---|---|---|---|---|---|---|---|
| TC-AUTH-01 | Valid user can log in | P1 | Pos | On the login page | 1. Enter `standard_user` / `secret_sauce` 2. Click Login | Redirected to `/inventory.html`; title "Products"; 6 products shown | ✅ `@smoke` |
| TC-AUTH-02 | Invalid credentials are rejected with a specific message (data-driven) | P1 | Neg | On the login page | For each row: enter username/password, click Login | Stays on the login page; error banner shows the exact message:<br>• empty username → "Username is required"<br>• empty password → "Password is required"<br>• wrong password → "Username and password do not match…"<br>• unknown user → same<br>• `locked_out_user` → "Sorry, this user has been locked out." | ✅ ★ |
| TC-AUTH-03 | Username is case-sensitive | P2 | Edge | On the login page | Enter `STANDARD_USER` / `secret_sauce` | Login rejected with the "do not match" error | ✅ |
| TC-AUTH-04 | Protected pages need a session (data-driven) | P1 | Neg / security | No session | Open `/inventory.html`, `/cart.html`, `/checkout-step-one.html` directly | Redirected to login; error "You can only access '<path>' when you are logged in." | ✅ |
| TC-AUTH-05 | Error banner can be dismissed | P3 | Edge | Error banner shown | Click the ✕ on the banner | Banner is removed | ✅ |
| TC-AUTH-06 | Logout ends the session | P1 | Pos | Logged in | 1. Open the menu 2. Click Logout 3. Open `/inventory.html` | Back on login; the protected page is no longer reachable | ✅ |

### F2 — Product catalog

| ID | Title | Pri | Type | Preconditions | Steps | Expected result | Auto |
|---|---|---|---|---|---|---|---|
| TC-INV-01 | Catalog shows complete and correct product data | P2 | Pos | Logged in | Look at the inventory | Exactly 6 products; each has a name, description, image and an "Add to cart" button; names and prices match the reference catalog | ✅ |
| TC-INV-02 | Sorting works for every option (data-driven) | P2 | Pos | Logged in | Choose each sort: A→Z, Z→A, price low→high, high→low | The displayed order equals the list sorted programmatically by that key | ✅ |
| TC-INV-03 | Product detail matches the listing | P3 | Pos | Logged in | Click a product name | The detail page shows the same name, description and price; "Back to products" returns to the list | ✅ |

### F3 — Shopping cart

| ID | Title | Pri | Type | Preconditions | Steps | Expected result | Auto |
|---|---|---|---|---|---|---|---|
| TC-CART-01 | Add several items; badge and cart contents match | P1 | Pos | Logged in, empty cart | Add 3 products, open the cart | Badge = 3; the cart lists exactly those 3, each with quantity 1 and its catalog price | ✅ `@smoke` |
| TC-CART-02 | Removing items updates the badge; badge hidden at 0 | P1 | Edge | 2 items in cart | Remove one from the inventory page, then the other from the cart page | Badge 2 → 1 → hidden; cart empty | ✅ |
| TC-CART-03 | Cart survives navigation and page reload | P2 | Pos | 2 items in cart | Open product detail, go back, reload the page | Badge still 2; same items in the cart | ✅ |
| TC-CART-04 | "Reset App State" empties the cart | P3 | Pos | Items in cart | Menu → Reset App State | Badge hidden; cart empty | ✅ |

### F4 — Checkout

| ID | Title | Pri | Type | Preconditions | Steps | Expected result | Auto |
|---|---|---|---|---|---|---|---|
| TC-CHK-01 | End-to-end purchase with correct totals | P1 | Pos | Logged in | 1. Add Backpack + Bike Light 2. Cart → Checkout 3. Fill first/last name and postal code → Continue 4. Check the overview 5. Finish | Overview lists both items; Item total = sum of catalog prices ($39.98); Tax = 8 % rounded to the cent ($3.20); Total = item total + tax ($43.18); "Thank you for your order!" shown; cart emptied | ✅ ★ `@smoke` |
| TC-CHK-02 | Customer info validation (data-driven) | P1 | Neg | At checkout step one | For each row, leave one field empty and click Continue | Stays on step one; error: "First Name is required" / "Last Name is required" / "Postal Code is required" | ✅ ★ |
| TC-CHK-03 | Cancel from the overview keeps the cart | P2 | Pos | On the overview | Click Cancel | Back on the inventory; badge unchanged | ✅ |
| TC-CHK-04 | Totals are correct across cart combinations (data-driven) | P1 | Edge | Logged in | Run checkout for: the cheapest single item; two items with the same price; all 6 items | Item total, tax (8 %, rounded) and total match the values computed from the reference catalog | ✅ |
| TC-CHK-05 | Checkout with an empty cart is blocked | P2 | Edge / Neg | Logged in, empty cart | Cart → Checkout | The shopper should not be able to start checkout with no items. **Actual: the app allows a $0.00 order (DEF-07).** | ✅ `@known-defect` |
| TC-CHK-06 | Unicode, apostrophes and long input are accepted | P3 | Edge | At checkout step one | Enter `Zoë`, `O'Brien-Nakamura`, a 10-character postal code | Continues to the overview without an error | ✅ |

### F5 — Defect detection (special user profiles)

| ID | Title | Pri | Type | User | Expected (correct) behaviour | Actual / Defect | Auto |
|---|---|---|---|---|---|---|---|
| TC-DEF-01 | Each product shows its own image | P2 | Neg | problem_user | 6 distinct image sources | All images are the same → **DEF-01** | ✅ `@known-defect` |
| TC-DEF-02 | Sorting works | P2 | Neg | problem_user | Z→A puts "Test.allTheThings() T-Shirt (Red)" first | Order unchanged → **DEF-02** | ✅ `@known-defect` |
| TC-DEF-03 | Checkout form keeps the typed values | P1 | Neg | problem_user | Last name keeps what was typed | Typing in Last Name overwrites First Name; Last Name stays empty → **DEF-03** | ✅ `@known-defect` |
| TC-DEF-04 | Order can be finished | P1 | Neg | error_user | Finish → confirmation page | Stays on the overview → **DEF-04** | ✅ `@known-defect` |
| TC-DEF-05 | Catalog prices are correct | P1 | Neg | visual_user | Prices equal the reference catalog | Random prices shown → **DEF-05** | ✅ `@known-defect` |
| TC-DEF-06 | Products render within the 3 s budget after login | P2 | Perf | performance_glitch_user | Product list visible in ≤ 3 s | ~5 s busy-wait → **DEF-06** | ✅ `@known-defect` |

### Summary

| Feature | Cases | Positive | Negative | Edge | Automated |
|---|---|---|---|---|---|
| Authentication | 6 | 2 | 2 | 2 | 6 |
| Catalog | 3 | 3 | 0 | 0 | 3 |
| Cart | 4 | 3 | 0 | 1 | 4 |
| Checkout | 6 | 2 | 1 | 3 | 6 |
| Defect detection | 6 | 0 | 5 | 0 (+1 perf) | 6 |
| **Total** | **25** | | | | **25** |

---

## 6. Defect log (found while exploring and designing tests)

| ID | Severity | Summary | Found by |
|---|---|---|---|
| DEF-01 | Medium | problem_user: every product shows the same image | TC-DEF-01 |
| DEF-02 | Medium | problem_user: sorting has no effect | TC-DEF-02 |
| DEF-03 | High | problem_user: Last Name input writes into First Name; checkout is blocked | TC-DEF-03 |
| DEF-04 | Critical | error_user: "Finish" does nothing; the order can't be placed | TC-DEF-04 |
| DEF-05 | Critical | visual_user: catalog prices are wrong / random | TC-DEF-05 |
| DEF-06 | Medium | performance_glitch_user: ~5 s before products render | TC-DEF-06 |
| DEF-07 | Medium | Any user can check out an empty cart and place a $0.00 order | TC-CHK-05 |

## 7. Future improvements

- Accessibility scans with `@axe-core/playwright` on every page.
- Run the Firefox and WebKit projects in CI (they are already defined in the config).
- API- or storage-level seeding of the cart for even faster setup.
- Visual-regression snapshots in a pinned Docker image so rendering stays deterministic.
