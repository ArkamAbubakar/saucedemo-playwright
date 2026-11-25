# Test Design: Sauce Demo (Swag Labs) web store

| | |
|---|---|
| **Application under test** | Sauce Demo (Swag Labs), https://www.saucedemo.com |
| **Automation tool** | Playwright Test with TypeScript |
| **Author** | Arkam Abu Bakar |
| **Version** | 2.0 |

---

## 1. About the application

Swag Labs is a small online shop. A shopper logs in, looks at six products, sorts them, puts some in
a cart and checks out in three steps: customer details, an order overview (item total, 8% tax and
grand total) and a confirmation page.

The site comes with six built-in accounts, all with the password `secret_sauce`. Each one behaves
differently on purpose, so I can test the normal flow and also show that the tests catch real bugs.

| Account | What it is meant to show |
|---|---|
| `standard_user` | Normal, healthy behaviour |
| `locked_out_user` | An account the business has disabled |
| `problem_user` | Broken images, broken sorting, broken checkout form |
| `performance_glitch_user` | Product list takes about 5 seconds to appear |
| `error_user` | Sorting throws errors and the order cannot be finished |
| `visual_user` | Wrong prices shown in the catalog |

**A note on APIs and databases.** Sauce Demo is a front-end only app. It has no REST API and no
database. The server only hands out the page and its images, and everything the app remembers is kept
in the browser: the login session is a cookie and the cart is a JSON list in localStorage. So I could
not write classic API or SQL tests. Instead, I test the two layers that do exist, the browser storage
(section F6) and the raw HTTP traffic (section F7). I would rather say this openly than invent
API tests for an app that has no API.

---

## 2. What I am testing (test case description)

### 2.1 Features in scope

| # | Feature | Why it matters to the business |
|---|---|---|
| F1 | Authentication: login, error messages, locked accounts, logout, protected pages | It is the front door. If it breaks nobody can buy, and it is also the security boundary. |
| F2 | Product catalog: listing, product data, sorting, product detail | This is where shoppers find things. A wrong price or a missing image costs sales. |
| F3 | Shopping cart: add, remove, badge count, persistence, reset | The cart holds the intent to buy. Bugs here lose orders quietly. |
| F4 | Checkout: form validation, tax and total calculation, cancel, completion | This is the revenue path. A calculation error means charging the wrong amount. |
| F5 | Defect detection with the special user accounts | Shows the suite can catch real problems, not only confirm the happy path. |
| F6 | Client-side data: the cookie and the cart stored in the browser | This is the app's "database". If it goes out of sync, the shopper sees the wrong cart. |
| F7 | HTTP layer: status codes, content types, failing requests | Catches broken assets and server problems that the UI can hide. |
| F8 | Session security: cookie flags, forged sessions | The whole session is one cookie, so its protection matters a lot. |
| F9 | Accessibility: automated WCAG 2 A and AA scan of each page | Shops have a legal and business reason to be usable by everyone. |
| F10 | Usability: keyboard use and a phone-sized screen | Many shoppers are on phones, and some never touch a mouse. |

### 2.2 Out of scope, and why

- **Payment processing.** There is no real payment gateway in the demo.
- **Third-party links** (the Sauce Labs "About" page, social links). They are not part of this app.
- **Pixel-by-pixel visual comparison.** Screenshots differ between operating systems and fonts, so
  these tests are flaky. I check visible data problems (images, prices) through the page content instead.
- **Load testing.** That needs a different tool such as k6 or JMeter. I only check how fast the page
  responds for one user (TC-DEF-06).
- **A full accessibility audit.** An automated scan finds only part of the issues. It is added as a
  safety net (F9), not as a replacement for manual review.

---

## 3. Test strategy (how I test it)

### 3.1 Approach

1. **Risk-based priorities.** I gave each case a priority from business impact and how likely it is
   to break:
   - P1: money or security (login, cart, checkout totals, session)
   - P2: shopper experience (sorting, persistence, accessibility)
   - P3: convenience (closing an error banner, reset)
2. **Test design techniques**
   - Equivalence partitioning: the kinds of invalid logins, filled and empty form fields.
   - Boundary and edge values: empty cart, badge going from 1 to 0, all six items at once, unicode
     and very long names, corrupted data in storage.
   - State transition: logged out, logged in, logged out again; cart badge states.
   - Data-driven tests: one test body runs over a table of inputs and expected results.
3. **Levels and types of testing**
   - End-to-end UI tests (the main part).
   - Negative and security tests (protected pages, locked account, cookie flags).
   - Client-side data checks (cookie and localStorage).
   - HTTP-level checks (status codes, content types, failing requests).
   - Calculation checks (tax and total computed independently).
   - Accessibility scan with axe-core.
   - Usability: keyboard and phone-sized screen.
   - A small performance check (time until the products show up).
4. **Suites, using tags**
   - `@smoke`: the critical path, 3 tests, a few seconds. Runs on every push.
   - Everything else is the full regression, run nightly or before a release.
   - `@known-defect`: a test that reproduces a bug which is still open (see 3.3).
5. **Cross-browser.** Chromium is the default. Firefox and WebKit are one switch away
   (`ALL_BROWSERS=true`).

### 3.2 Framework choices

| Decision | Choice | Why |
|---|---|---|
| Tool | Playwright Test | Waits for elements by itself, which removes most flaky tests. It runs Chromium, Firefox and WebKit from one API, runs tests in parallel, and has a trace viewer, video and screenshots for debugging. It can also make plain HTTP calls, so one tool covers UI and HTTP checks. |
| Language | TypeScript | The compiler catches wrong page-object calls and typos before the test runs. |
| Structure | Page Object Model plus a header component | Selectors live in one place. If the UI changes I edit one file, not every test. |
| Selectors | `data-test` attributes via `getByTestId` | They are made for testing and do not change when the styling or wording changes. |
| Setup | Custom Playwright fixtures | Tests get ready-made page objects, with no repeated setup code. |
| Login | Session injection (the fixture sets the `session-username` cookie) | Only the login tests use the login form. All other tests skip it, so they are faster and a login bug does not break unrelated tests. |
| Test data | Typed data files (`users.ts`, `products.ts`) | One source of truth. The expected prices work as an independent reference. |
| Money | Integer cents (`price.ts`) | Avoids floating point rounding mistakes. |
| Accessibility | `@axe-core/playwright` | The standard open-source engine for automated WCAG checks. |
| Environment | `BASE_URL` variable | The same tests can run against production, staging or a local build. |
| CI | GitHub Actions plus an HTML report | Shows the suite is ready for a pipeline. |

### 3.3 How I handle known bugs

Tests for known bugs check the correct behaviour and are marked with Playwright's `test.fail()`,
together with a defect ID.

- While the bug exists, the test fails as expected, so the run stays green and the bug is still
  listed in the report.
- Once a developer fixes it, the test unexpectedly passes and turns red. That tells the team to remove
  the marker so it becomes a normal regression test.

This is better than deleting or skipping the test, because the bug stays visible and we find out
the moment it is fixed.

### 3.4 Entry and exit criteria

- **Entry:** the site is reachable at `BASE_URL` and the demo accounts work.
- **Exit:** all P1 tests pass, there are no unexpected failures, and every known bug has a DEF-ID.

---

## 4. Rationale (why these tests, in this order)

- **Checkout totals come first (TC-CHK-01, TC-CHK-04).** This is where the shop takes money. The
  tests work out the expected total from my own price list and do not copy the numbers shown on
  screen. A test that reads the answer from the page can never find a wrong answer.
- **Login and protected pages next (TC-AUTH-02, TC-AUTH-04).** A locked user getting in, or a private
  page opening without a session, is a serious security problem.
- **Session cookie checks (F8).** The session is just a username in a cookie, so I check the cookie's
  flags and that a hand-made cookie cannot get a locked user in.
- **Form validation (TC-CHK-02)** protects order data. An order with no name or postal code cannot be
  shipped.
- **Cart state (TC-CART, TC-DATA)** is where money is lost quietly: a badge that disagrees with the
  cart means abandoned or wrong orders. TC-DATA compares the stored cart with what the page shows.
- **HTTP checks (TC-NET)** catch problems the UI hides, such as a product image that returns an
  error, or a server answering 404 for a page that still renders.
- **Sorting and catalog data (TC-INV)** are P2. They hurt the experience but not money or security
  directly.
- **Accessibility and usability (TC-A11Y, TC-UX)** are P2. They matter for legal reasons and for
  shoppers on phones or keyboards.
- **Special-user tests (TC-DEF)** show that the suite can fail when the product is wrong. A suite that
  only ever passes proves very little.
- **Checkout with an empty cart (TC-CHK-05)** is something I found while exploring. The app accepts
  a $0.00 order. I log it as a defect and do not treat it as "how the app works".

---

## 5. Test cases

Legend: Pos = positive, Neg = negative, Edge = boundary or unusual input. The star marks the two
cases I implement live in the video.

### F1 Authentication

| ID | Title | Pri | Type | Preconditions | Steps | Expected result |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | Valid user can log in (`@smoke`) | P1 | Pos | On the login page | 1. Enter `standard_user` / `secret_sauce` 2. Click Login | Goes to `/inventory.html`, title is "Products", 6 products shown |
| TC-AUTH-02 ★ | Invalid logins are rejected with the right message (data-driven) | P1 | Neg | On the login page | For each row: enter the username and password, click Login | Stays on the login page and shows the exact message:<br>empty username: "Username is required"<br>empty password: "Password is required"<br>wrong password: "Username and password do not match any user in this service"<br>unknown user: same message<br>locked-out user: "Sorry, this user has been locked out." |
| TC-AUTH-03 | Username is case-sensitive | P2 | Edge | On the login page | Enter `STANDARD_USER` / `secret_sauce` | Rejected with the "do not match" message |
| TC-AUTH-04 | Private pages need a session (data-driven) | P1 | Neg, security | No session | Open `/inventory.html`, `/cart.html`, `/checkout-step-one.html` directly | Sent to the login page with "You can only access '<path>' when you are logged in." |
| TC-AUTH-05 | Error banner can be closed | P3 | Edge | Error banner showing | Click the X on the banner | Banner disappears |
| TC-AUTH-06 | Logout ends the session | P1 | Pos | Logged in | 1. Open the menu 2. Click Logout 3. Open `/inventory.html` | Back on the login page, and the private page is no longer reachable |

### F2 Product catalog

| ID | Title | Pri | Type | Preconditions | Steps | Expected result |
|---|---|---|---|---|---|---|
| TC-INV-01 | Catalog shows complete and correct data | P2 | Pos | Logged in | Look at the product list | Exactly 6 products, each with name, description, image and an Add to cart button. Names and prices match the reference list |
| TC-INV-02 | Every sort option works (data-driven) | P2 | Pos | Logged in | Pick A to Z, Z to A, price low to high, price high to low | The order on screen equals the list sorted by the test itself |
| TC-INV-03 | Product detail matches the list | P3 | Pos | Logged in | Click a product name | Detail page shows the same name, description and price; Back to products returns to the list |

### F3 Shopping cart

| ID | Title | Pri | Type | Preconditions | Steps | Expected result |
|---|---|---|---|---|---|---|
| TC-CART-01 | Add items: badge and cart match (`@smoke`) | P1 | Pos | Logged in, empty cart | Add 3 products, open the cart | Badge shows 3, cart lists exactly those 3, each quantity 1 with its catalog price |
| TC-CART-02 | Removing items updates the badge, hidden at 0 | P1 | Edge | 2 items in cart | Remove one on the product list, the other on the cart page | Badge goes 2, 1, then disappears. Cart is empty |
| TC-CART-03 | Cart survives navigation and reload | P2 | Pos | 2 items in cart | Open a product, go back, reload | Badge still 2, same items in the cart |
| TC-CART-04 | Reset App State empties the cart | P3 | Pos | Items in cart | Menu, Reset App State | Badge hidden, cart empty |

### F4 Checkout

| ID | Title | Pri | Type | Preconditions | Steps | Expected result |
|---|---|---|---|---|---|---|
| TC-CHK-01 ★ | End-to-end purchase with correct totals (`@smoke`) | P1 | Pos | Logged in | 1. Add Backpack and Bike Light 2. Cart, then Checkout 3. Fill first name, last name, postal code, Continue 4. Check the overview 5. Finish | Overview lists both items. Item total is $39.98 (sum of catalog prices). Tax is $3.20 (8%, rounded to the cent). Total is $43.18. "Thank you for your order!" is shown and the cart is empty |
| TC-CHK-02 | Customer info validation (data-driven) | P1 | Neg | On checkout step one | For each row, leave one field empty and click Continue | Stays on step one and shows "First Name is required", "Last Name is required" or "Postal Code is required" |
| TC-CHK-03 | Cancel on the overview keeps the cart | P2 | Pos | On the overview | Click Cancel | Back on the product list, badge unchanged |
| TC-CHK-04 | Totals are right for different carts (data-driven) | P1 | Edge | Logged in | Check out with: the cheapest single item; two items with the same price; all 6 items | Item total, tax (8%, rounded) and total match what the test calculates from the price list |
| TC-CHK-05 | Checkout with an empty cart is blocked | P2 | Edge, Neg | Logged in, empty cart | Cart, then Checkout | The shopper should not be able to start checkout. **Actual: a $0.00 order is allowed (DEF-07)** |
| TC-CHK-06 | Unicode, apostrophes and long input are accepted | P3 | Edge | On checkout step one | Enter `Zoë`, `O'Brien-Nakamura` and a 10-character postal code | Moves on to the overview without an error |

### F5 Defect detection (special users)

| ID | Title | Pri | Type | User | Correct behaviour | What actually happens |
|---|---|---|---|---|---|---|
| TC-DEF-01 | Each product shows its own image | P2 | Neg | problem_user | 6 different image files | All images are the same (DEF-01) |
| TC-DEF-02 | Sorting works | P2 | Neg | problem_user | Z to A puts "Test.allTheThings() T-Shirt (Red)" first | Order does not change (DEF-02) |
| TC-DEF-03 | Checkout form keeps typed values | P1 | Neg | problem_user | Last name keeps what was typed | Typing in Last Name overwrites First Name (DEF-03) |
| TC-DEF-04 | The order can be finished | P1 | Neg | error_user | Finish leads to the confirmation page | Nothing happens (DEF-04) |
| TC-DEF-05 | Catalog prices are correct | P1 | Neg | visual_user | Prices equal the reference list | Random prices are shown (DEF-05) |
| TC-DEF-06 | Products appear within 3 seconds of login | P2 | Perf | performance_glitch_user | List visible in 3 s or less | Takes about 5 s (DEF-06) |

### F6 Client-side data (the app's "database")

| ID | Title | Pri | Type | Preconditions | Steps | Expected result |
|---|---|---|---|---|---|---|
| TC-DATA-01 | Stored cart matches what was added and removed | P1 | Pos | Logged in | Add Backpack and Bike Light, read `cart-contents` from localStorage, remove the Backpack, read again | First `[4, 0]`, then `[0]` (the product ids) |
| TC-DATA-02 | Reset App State clears the stored cart | P2 | Pos | 2 items in cart | Menu, Reset App State, read localStorage | `cart-contents` is empty |
| TC-DATA-03 | Session cookie is created on login and removed on logout | P1 | Pos | Logged out | Check cookies before login, after login, after logout | No cookie, then `session-username=standard_user`, then no cookie |
| TC-DATA-04 | A cart belongs to one browser profile | P2 | Edge | Logged in, 1 item | Open a second, separate browser profile and log in as the same user | The second profile shows an empty cart |
| TC-DATA-05 | Corrupted stored cart does not break the page | P3 | Edge | Logged in | Put `[999]` (an id that does not exist) into `cart-contents` and reload | Page still loads with all 6 products |

### F7 HTTP layer

| ID | Title | Pri | Type | Steps | Expected result |
|---|---|---|---|---|---|
| TC-NET-01 | Home page is served as HTML | P2 | Pos | Send `GET /` | Status 200, content type `text/html`, body contains "Swag Labs" |
| TC-NET-02 | A full purchase causes no failing requests | P1 | Pos | Log in, buy one item, watching the network | No request to the app's own host returns 4xx or 5xx |
| TC-NET-03 | Product images are real images | P2 | Pos | Request each product image URL | Each returns 200 with a content type starting with `image/` |
| TC-NET-04 | App routes answer with a success status | P3 | Neg | Send `GET /inventory.html` | Should be 200. **Actual: 404 even though the page renders in a browser (DEF-09)** |

### F8 Session security

| ID | Title | Pri | Type | Steps | Expected result |
|---|---|---|---|---|---|
| TC-SEC-01 | Session cookie is HttpOnly and Secure | P1 | Neg | Log in and read the cookie flags | Both flags set. **Actual: neither is set (DEF-08)** |
| TC-SEC-02 | A forged cookie cannot let a locked-out user in | P1 | Neg | Set `session-username=locked_out_user` by hand and open `/inventory.html` | Sent back to the login page |

### F9 Accessibility

| ID | Title | Pri | Type | Expected result |
|---|---|---|---|---|
| TC-A11Y-01 | Login page | P2 | Pos | axe finds no WCAG 2 A or AA violations |
| TC-A11Y-02 | Product list | P2 | Pos | Same |
| TC-A11Y-03 | Cart page | P2 | Pos | Same |
| TC-A11Y-04 | Checkout form and overview | P2 | Pos | Same, on both pages |

### F10 Usability

| ID | Title | Pri | Type | Steps | Expected result |
|---|---|---|---|---|---|
| TC-UX-01 | Enter key submits the login form | P2 | Pos | Fill in valid credentials and press Enter | Logged in |
| TC-UX-02 | Tab order on the login page | P3 | Pos | Focus username, press Tab twice | Focus moves to the password field, then to the Login button |
| TC-UX-03 | A purchase works on a phone-sized screen | P2 | Pos | At 390 x 844, buy one item to the end | Order is completed and the page does not scroll sideways |

### Summary

| Feature | Cases | Automated |
|---|---|---|
| F1 Authentication | 6 | 6 |
| F2 Catalog | 3 | 3 |
| F3 Cart | 4 | 4 |
| F4 Checkout | 6 | 6 |
| F5 Defect detection | 6 | 6 |
| F6 Client-side data | 5 | 5 |
| F7 HTTP layer | 4 | 4 |
| F8 Session security | 2 | 2 |
| F9 Accessibility | 4 | 4 |
| F10 Usability | 3 | 3 |
| **Total** | **43** | **43** |

Some data-driven cases run several times, so the 43 cases become 56 automated tests.

---

## 6. Defects found

| ID | Severity | Summary | Found by |
|---|---|---|---|
| DEF-01 | Medium | problem_user: every product shows the same image | TC-DEF-01 |
| DEF-02 | Medium | problem_user: sorting has no effect | TC-DEF-02 |
| DEF-03 | High | problem_user: typing in Last Name writes into First Name, so checkout is blocked | TC-DEF-03 |
| DEF-04 | Critical | error_user: Finish does nothing, the order cannot be placed | TC-DEF-04 |
| DEF-05 | Critical | visual_user: catalog prices are wrong | TC-DEF-05 |
| DEF-06 | Medium | performance_glitch_user: products take about 5 s to appear | TC-DEF-06 |
| DEF-07 | Medium | Any user can check out an empty cart and place a $0.00 order | TC-CHK-05 |
| DEF-08 | Medium | The session cookie is not HttpOnly and not Secure, so a script on the page can read it and it can travel over plain HTTP | TC-SEC-01 |
| DEF-09 | Low | The server answers HTTP 404 for app pages such as `/inventory.html` even though the page renders. Monitoring tools and crawlers will see an error | TC-NET-04 |

I also tried to bypass the lock with a forged cookie (TC-SEC-02). The app handled that correctly,
so it is a normal passing test and not a defect.

## 7. Limits and next steps

- The accessibility scan is automatic. Things like logical reading order and screen reader wording
  still need a person to check.
- There is no real API or database to test in this app. If it were extended with a backend, I would
  add contract tests for the endpoints and check the stored orders directly.
- Next step: run Firefox and WebKit in CI as well, and add visual snapshots in a pinned Docker image.
