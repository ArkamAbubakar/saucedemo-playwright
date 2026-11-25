import { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../src/fixtures/test';
import { PRODUCTS } from '../src/data/products';
import { DEFAULT_CUSTOMER } from '../src/data/users';

/**
 * F9 - Accessibility. An axe-core scan against the WCAG 2.0 A and AA rules, one test per page.
 * Automated scans only find part of the problems, so this is a safety net and not a full audit.
 */
async function violationsOn(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length}`);
}

test.describe('Accessibility (axe, WCAG 2 A/AA)', () => {
  test('TC-A11Y-01 login page has no violations', async ({ page, loginPage }) => {
    await loginPage.goto();
    await expect(loginPage.loginButton).toBeVisible();

    expect(await violationsOn(page)).toEqual([]);
  });

  test('TC-A11Y-02 inventory page has no violations', async ({ page, loggedIn }) => {
    await expect(loggedIn.items).toHaveCount(6);

    expect(await violationsOn(page)).toEqual([]);
  });

  test('TC-A11Y-03 cart page has no violations', async ({ page, loggedIn, cartPage }) => {
    await loggedIn.addToCart(PRODUCTS.backpack);
    await loggedIn.header.openCart();
    await expect(cartPage.cartItems).toHaveCount(1);

    expect(await violationsOn(page)).toEqual([]);
  });

  test('TC-A11Y-04 checkout form and overview have no violations', async ({
    page, loggedIn, cartPage, checkoutInfoPage, checkoutOverviewPage,
  }) => {
    await loggedIn.addToCart(PRODUCTS.backpack);
    await loggedIn.header.openCart();
    await cartPage.checkout();
    expect(await violationsOn(page), 'step one').toEqual([]);

    await checkoutInfoPage.submit(DEFAULT_CUSTOMER);
    await expect(checkoutOverviewPage.totalLabel).toBeVisible();
    expect(await violationsOn(page), 'step two').toEqual([]);
  });
});
