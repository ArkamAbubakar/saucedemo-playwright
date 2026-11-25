import { test, expect } from '../src/fixtures/test';
import { PRODUCTS } from '../src/data/products';
import { DEFAULT_CUSTOMER, PASSWORD, USERS } from '../src/data/users';

/** F10 - Usability: keyboard use and a phone-sized screen. */
test.describe('Usability', () => {
  test('TC-UX-01 pressing Enter submits the login form', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.usernameInput.fill(USERS.standard);
    await loginPage.passwordInput.fill(PASSWORD);

    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/inventory\.html$/);
  });

  test('TC-UX-02 tab order on the login page is username, password, button', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.usernameInput.focus();

    await page.keyboard.press('Tab');
    await expect(loginPage.passwordInput).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(loginPage.loginButton).toBeFocused();
  });

  test.describe('on a phone-sized screen', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('TC-UX-03 a purchase can be completed at 390x844', async ({
      page, loggedIn, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage,
    }) => {
      await loggedIn.addToCart(PRODUCTS.onesie);
      await loggedIn.header.openCart();
      await expect(cartPage.cartItems).toHaveCount(1);
      await cartPage.checkout();
      await checkoutInfoPage.submit(DEFAULT_CUSTOMER);
      await checkoutOverviewPage.finish();

      await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
      const scrollsSideways = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(scrollsSideways, 'page should not scroll sideways').toBe(false);
    });
  });
});
