import { test, expect } from '../src/fixtures/test';
import { DEFAULT_CUSTOMER, PASSWORD, USERS } from '../src/data/users';
import { ALL_PRODUCTS, PRODUCTS } from '../src/data/products';

/**
 * F5 — Defect detection with Sauce Demo's special user profiles.
 *
 * Each test asserts the CORRECT business behaviour and is marked with test.fail()
 * because the defect is currently open. Result semantics:
 *   - bug still present  -> test fails as expected   -> reported as passed (green)
 *   - bug fixed          -> test unexpectedly passes -> reported as FAILED (red),
 *                           telling us to remove the marker and keep it as a regression guard.
 */
function knownDefect(id: string, summary: string): void {
  test.info().annotations.push({ type: 'defect', description: `${id}: ${summary}` });
  test.fail(true, `${id} is open`);
}

test.describe('Known defects — problem_user', () => {
  test.use({ user: USERS.problem });

  test('TC-DEF-01 each product shows its own image @known-defect', async ({ loggedIn }) => {
    knownDefect('DEF-01', 'every product shows the same image');

    const sources = await loggedIn.getImageSources();

    expect(new Set(sources).size, 'each product should have a distinct image').toBe(ALL_PRODUCTS.length);
  });

  test('TC-DEF-02 sorting Z to A works @known-defect', async ({ loggedIn }) => {
    knownDefect('DEF-02', 'sorting has no effect');

    await loggedIn.sortBy('za');

    await expect(loggedIn.itemNames.first()).toHaveText(PRODUCTS.redTShirt.name, { timeout: 2_000 });
  });

  test('TC-DEF-03 checkout form keeps the typed last name @known-defect', async ({
    loggedIn,
    cartPage,
    checkoutInfoPage,
  }) => {
    knownDefect('DEF-03', 'typing in Last Name overwrites First Name');

    await loggedIn.addToCart(PRODUCTS.backpack);
    await loggedIn.header.openCart();
    await cartPage.checkout();

    await checkoutInfoPage.fillCustomerInfo(DEFAULT_CUSTOMER);

    await expect(checkoutInfoPage.firstNameInput).toHaveValue(DEFAULT_CUSTOMER.firstName, { timeout: 2_000 });
    await expect(checkoutInfoPage.lastNameInput).toHaveValue(DEFAULT_CUSTOMER.lastName, { timeout: 2_000 });
  });
});

test.describe('Known defects — error_user', () => {
  test.use({ user: USERS.error });

  test('TC-DEF-04 order can be finished @known-defect', async ({
    page,
    loggedIn,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
  }) => {
    knownDefect('DEF-04', '"Finish" does nothing; order cannot be placed');

    await loggedIn.addToCart(PRODUCTS.backpack);
    await loggedIn.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.submit(DEFAULT_CUSTOMER);
    await checkoutOverviewPage.finish();

    await expect(page).toHaveURL(/checkout-complete\.html$/, { timeout: 3_000 });
  });
});

test.describe('Known defects — visual_user', () => {
  test.use({ user: USERS.visual });

  test('TC-DEF-05 catalog prices match the reference catalog @known-defect', async ({ loggedIn }) => {
    knownDefect('DEF-05', 'catalog shows wrong/random prices');

    const names = await loggedIn.getProductNames();
    const prices = await loggedIn.getProductPricesCents();
    const shown = Object.fromEntries(names.map((n, i) => [n, prices[i]]));
    const expected = Object.fromEntries(ALL_PRODUCTS.map((p) => [p.name, p.priceCents]));

    expect(shown).toEqual(expected);
  });
});

test.describe('Known defects — performance_glitch_user', () => {
  const BUDGET_MS = 3_000;

  test(`TC-DEF-06 products render within ${BUDGET_MS} ms of login @known-defect`, async ({
    loginPage,
    inventoryPage,
  }) => {
    knownDefect('DEF-06', '~5 s busy-wait before the product list renders');

    await loginPage.goto();
    const start = Date.now();
    await loginPage.login(USERS.performanceGlitch, PASSWORD);
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 15_000 });
    const elapsed = Date.now() - start;
    test.info().annotations.push({ type: 'measured', description: `${elapsed} ms` });

    expect(elapsed, `render time ${elapsed} ms exceeds budget`).toBeLessThanOrEqual(BUDGET_MS);
  });
});
