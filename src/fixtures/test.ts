import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CartPage } from '../pages/CartPage';
import {
  CheckoutCompletePage,
  CheckoutInfoPage,
  CheckoutOverviewPage,
} from '../pages/CheckoutPages';
import { USERS, Username } from '../data/users';

/**
 * Custom fixtures:
 *  - Every page object is injected ready-to-use (no `new XPage(page)` in tests).
 *  - `user` is an option: override per file/describe with `test.use({ user: USERS.problem })`.
 *  - `loggedIn` logs in by injecting the app's session cookie instead of driving the
 *    login form. Only the auth specs exercise the real form; everything else starts
 *    authenticated in ~0 ms and is isolated from login-page regressions.
 */
interface Options {
  user: Username;
}

interface Pages {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  productDetailPage: ProductDetailPage;
  cartPage: CartPage;
  checkoutInfoPage: CheckoutInfoPage;
  checkoutOverviewPage: CheckoutOverviewPage;
  checkoutCompletePage: CheckoutCompletePage;
  /** Authenticated session as `user`, landed on the inventory page. */
  loggedIn: InventoryPage;
}

export const test = base.extend<Options & Pages>({
  user: [USERS.standard, { option: true }],

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  productDetailPage: async ({ page }, use) => use(new ProductDetailPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutInfoPage: async ({ page }, use) => use(new CheckoutInfoPage(page)),
  checkoutOverviewPage: async ({ page }, use) => use(new CheckoutOverviewPage(page)),
  checkoutCompletePage: async ({ page }, use) => use(new CheckoutCompletePage(page)),

  loggedIn: async ({ context, inventoryPage, user, baseURL }, use) => {
    if (!baseURL) throw new Error('baseURL must be configured in playwright.config.ts');
    // Sauce Demo keeps the session in a client-side cookie named "session-username".
    await context.addCookies([{ name: 'session-username', value: user, url: baseURL }]);
    await inventoryPage.goto();
    await expect(inventoryPage.inventoryList, 'session injection should land on inventory').toBeVisible();
    await use(inventoryPage);
  },
});

export { expect };
