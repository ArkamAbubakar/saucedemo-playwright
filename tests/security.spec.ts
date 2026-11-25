import { test, expect } from '../src/fixtures/test';
import { LOGIN_ERRORS, PASSWORD, USERS } from '../src/data/users';

/** F8 - Session security. The whole session is one cookie, so it deserves its own checks. */
test.describe('Session security', () => {
  test('TC-SEC-01 session cookie is HttpOnly and Secure @known-defect', async ({
    context, loginPage, inventoryPage,
  }) => {
    test.fail(true, 'DEF-08: session-username can be read by scripts and is not marked Secure');
    test.info().annotations.push({ type: 'defect', description: 'DEF-08' });

    await loginPage.goto();
    await loginPage.login(USERS.standard, PASSWORD);
    await expect(inventoryPage.inventoryList).toBeVisible();

    const cookie = (await context.cookies()).find((c) => c.name === 'session-username');
    expect(cookie?.httpOnly, 'HttpOnly').toBe(true);
    expect(cookie?.secure, 'Secure').toBe(true);
  });

  test('TC-SEC-02 a forged cookie cannot get a locked-out user in', async ({
    page, context, loginPage, baseURL,
  }) => {
    // The session is only a username, so setting the cookie by hand is the obvious way around the
    // login form. The app should still refuse an account that is locked.
    await context.addCookies([{ name: 'session-username', value: USERS.lockedOut, url: baseURL! }]);
    await page.goto('/inventory.html');

    await expect(loginPage.errorMessage).toHaveText(LOGIN_ERRORS.notLoggedIn('/inventory.html'));
  });
});
