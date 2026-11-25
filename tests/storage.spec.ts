import { Page } from '@playwright/test';
import { test, expect } from '../src/fixtures/test';
import { PRODUCTS } from '../src/data/products';
import { PASSWORD, USERS } from '../src/data/users';

/**
 * F6 - Client-side data.
 *
 * Sauce Demo has no database and no REST API. Everything it remembers lives in the browser:
 * the login session is a cookie and the cart is a JSON array in localStorage. These tests look
 * at that storage directly, which is the closest we can get to a data-layer test for this app.
 */

/** Reads the raw cart array the app keeps in localStorage. */
const readStoredCart = (page: Page) =>
  page.evaluate<number[]>(() => JSON.parse(localStorage.getItem('cart-contents') ?? '[]'));

test.describe('Client-side data', () => {
  test('TC-DATA-01 stored cart matches what the shopper added and removed', async ({ page, loggedIn }) => {
    await loggedIn.addToCart(PRODUCTS.backpack, PRODUCTS.bikeLight);
    expect(await readStoredCart(page)).toEqual([PRODUCTS.backpack.id, PRODUCTS.bikeLight.id]);

    await loggedIn.removeFromCart(PRODUCTS.backpack);
    expect(await readStoredCart(page)).toEqual([PRODUCTS.bikeLight.id]);
  });

  test('TC-DATA-02 Reset App State clears the stored cart', async ({ page, loggedIn }) => {
    await loggedIn.addToCart(PRODUCTS.onesie, PRODUCTS.redTShirt);
    expect(await readStoredCart(page)).toHaveLength(2);

    await loggedIn.header.resetAppState();

    expect(await readStoredCart(page)).toEqual([]);
  });

  test('TC-DATA-03 session cookie is created on login and removed on logout', async ({
    context, loginPage, inventoryPage,
  }) => {
    const sessionCookie = async () =>
      (await context.cookies()).find((c) => c.name === 'session-username');

    await loginPage.goto();
    expect(await sessionCookie(), 'no session before login').toBeUndefined();

    await loginPage.login(USERS.standard, PASSWORD);
    await expect(inventoryPage.inventoryList).toBeVisible();
    expect((await sessionCookie())?.value).toBe(USERS.standard);

    await inventoryPage.header.logout();
    await expect(loginPage.loginButton).toBeVisible();
    expect(await sessionCookie(), 'session removed after logout').toBeUndefined();
  });

  test('TC-DATA-04 a cart belongs to one browser profile only', async ({ browser, loggedIn, baseURL }) => {
    await loggedIn.addToCart(PRODUCTS.backpack);
    await expect(loggedIn.header.cartBadge).toHaveText('1');

    // A second, separate browser profile logs in as the same user.
    const other = await browser.newContext();
    await other.addCookies([{ name: 'session-username', value: USERS.standard, url: baseURL! }]);
    const otherPage = await other.newPage();
    await otherPage.goto(`${baseURL}/inventory.html`);

    await expect(otherPage.getByTestId('inventory-list')).toBeVisible();
    await expect(otherPage.getByTestId('shopping-cart-badge')).toBeHidden();
    await other.close();
  });

  test('TC-DATA-05 a corrupted cart in storage does not break the page', async ({ page, loggedIn }) => {
    // Bad data on purpose: an id that is not in the catalog.
    await page.evaluate(() => localStorage.setItem('cart-contents', '[999]'));
    await page.reload();

    await expect(loggedIn.inventoryList).toBeVisible();
    await expect(loggedIn.items).toHaveCount(6);
  });
});
