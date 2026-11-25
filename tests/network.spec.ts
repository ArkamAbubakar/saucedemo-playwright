import { test, expect } from '../src/fixtures/test';
import { PRODUCTS } from '../src/data/products';
import { DEFAULT_CUSTOMER, PASSWORD, USERS } from '../src/data/users';

/**
 * F7 - HTTP layer.
 *
 * There is no business API to call here, so these tests look at the HTTP traffic the app
 * produces (page events) and at raw responses (Playwright's `request` client).
 */
test.describe('HTTP layer', () => {
  test('TC-NET-01 home page is served as HTML with status 200', async ({ request }) => {
    const response = await request.get('/');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');
    expect(await response.text()).toContain('Swag Labs');
  });

  test('TC-NET-02 a full purchase makes no failing requests to the app', async ({
    page, baseURL, loginPage, inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage,
  }) => {
    // Fonts and analytics come from other hosts and are not ours to judge,
    // so only same-origin requests count.
    const failures: string[] = [];
    page.on('response', (r) => {
      if (r.url().startsWith(baseURL!) && r.status() >= 400) failures.push(`${r.status()} ${r.url()}`);
    });

    await loginPage.goto();
    await loginPage.login(USERS.standard, PASSWORD);
    await inventoryPage.addToCart(PRODUCTS.backpack);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.submit(DEFAULT_CUSTOMER);
    await checkoutOverviewPage.finish();
    await expect(checkoutCompletePage.completeHeader).toBeVisible();

    expect(failures, 'same-origin requests that returned 4xx or 5xx').toEqual([]);
  });

  test('TC-NET-03 every product image is delivered as an image', async ({ page, loggedIn }) => {
    const sources = await loggedIn.getImageSources();
    expect(sources).toHaveLength(6);

    for (const src of sources) {
      const response = await page.request.get(src);
      expect(response.status(), src).toBe(200);
      expect(response.headers()['content-type'], src).toMatch(/^image\//);
    }
  });

  test('TC-NET-04 app routes answer with a success status @known-defect', async ({ request }) => {
    test.fail(true, 'DEF-09: the server answers 404 for app routes even though the page renders');
    test.info().annotations.push({ type: 'defect', description: 'DEF-09' });

    const response = await request.get('/inventory.html');

    expect(response.status()).toBe(200);
  });
});
