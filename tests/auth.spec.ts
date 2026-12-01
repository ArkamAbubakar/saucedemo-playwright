import { test, expect } from '../src/fixtures/test';
import { LOGIN_ERRORS, PASSWORD, USERS } from '../src/data/users';

/**
 * F1 — Authentication. These are the ONLY specs that drive the real login form;
 * all other specs use session injection via the `loggedIn` fixture.
 */
test.describe('Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('TC-AUTH-01 valid user can log in @smoke', async ({ page, loginPage, inventoryPage }) => {
    await loginPage.login(USERS.standard, PASSWORD);

    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.items).toHaveCount(6);
  });

  // TC-AUTH-02
  const invalidLogins = [
    ['empty username', '', PASSWORD, LOGIN_ERRORS.usernameRequired],
    ['empty password', USERS.standard, '', LOGIN_ERRORS.passwordRequired],
    ['wrong password', USERS.standard, 'wrong', LOGIN_ERRORS.invalidCredentials],
    ['unknown user', 'nobody', PASSWORD, LOGIN_ERRORS.invalidCredentials],
    ['locked-out user', USERS.lockedOut, PASSWORD, LOGIN_ERRORS.lockedOut], 
  ];

  for (const [scenario, username, password, error] of invalidLogins) {
    test(`TC-AUTH-02 login is rejected for ${scenario}`, async ({ loginPage }) => {
      await loginPage.login(username, password);
      await expect(loginPage.errorMessage).toHaveText(error);
      await expect(loginPage.loginButton).toBeVisible();
    });
  }

  test('TC-AUTH-03 username is case-sensitive', async ({ loginPage }) => {
    await loginPage.login(USERS.standard.toUpperCase(), PASSWORD);

    await expect(loginPage.errorMessage).toHaveText(LOGIN_ERRORS.invalidCredentials);
  });

  // TC-AUTH-04 — security: protected routes must not render without a session.
  for (const path of ['/inventory.html', '/cart.html', '/checkout-step-one.html']) {
    test(`TC-AUTH-04 ${path} is not reachable without a session`, async ({ page, loginPage }) => {
      await page.goto(path);

      await expect(loginPage.errorMessage).toHaveText(LOGIN_ERRORS.notLoggedIn(path));
      await expect(loginPage.loginButton).toBeVisible();
    });
  }

  test('TC-AUTH-05 error banner can be dismissed', async ({ loginPage }) => {
    await loginPage.login('', '');
    await expect(loginPage.errorMessage).toBeVisible();

    await loginPage.dismissError();

    await expect(loginPage.errorMessage).toBeHidden();
  });

  test('TC-AUTH-06 logout ends the session', async ({ page, loginPage, inventoryPage }) => {
    await loginPage.login(USERS.standard, PASSWORD);
    await expect(inventoryPage.inventoryList).toBeVisible();

    await inventoryPage.header.logout();
    await expect(loginPage.loginButton).toBeVisible();

    // The old session must be gone: protected page bounces back to login.
    await page.goto('/inventory.html');
    await expect(loginPage.errorMessage).toHaveText(LOGIN_ERRORS.notLoggedIn('/inventory.html'));
  });
});
