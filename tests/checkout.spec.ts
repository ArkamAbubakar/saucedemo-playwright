import { test, expect } from '../src/fixtures/test';
import { CHECKOUT_ERRORS, CustomerInfo, DEFAULT_CUSTOMER } from '../src/data/users';
import { PRODUCTS, ALL_PRODUCTS, Product } from '../src/data/products';
import { expectedTotals, formatCents } from '../src/utils/price';

/** F4 — Checkout (revenue path) */
test.describe('Checkout', () => {
  test('TC-CHK-01 end-to-end purchase with correct totals @smoke', async ({
    page,
    loggedIn,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    const selection = [PRODUCTS.backpack, PRODUCTS.bikeLight];
    // Oracle: computed from the reference catalog, NOT read from the UI.
    const expected = expectedTotals(selection);

    await test.step('Add products to the cart', async () => {
      await loggedIn.addToCart(...selection);
      await expect(loggedIn.header.cartBadge).toHaveText('2');
    });

    await test.step('Go to checkout and enter customer info', async () => {
      await loggedIn.header.openCart();
      await cartPage.checkout();
      await checkoutInfoPage.submit(DEFAULT_CUSTOMER);
    });

    await test.step('Verify the order overview: items, item total, 8% tax, total', async () => {
      await expect(page).toHaveURL(/checkout-step-two\.html$/);
      await expect(checkoutOverviewPage.itemNames).toHaveText(selection.map((p) => p.name));
      await expect(checkoutOverviewPage.subtotalLabel).toHaveText(`Item total: ${formatCents(expected.itemTotalCents)}`);
      await expect(checkoutOverviewPage.taxLabel).toHaveText(`Tax: ${formatCents(expected.taxCents)}`);
      await expect(checkoutOverviewPage.totalLabel).toHaveText(`Total: ${formatCents(expected.totalCents)}`);
    });

    await test.step('Place the order and verify confirmation', async () => {
      await checkoutOverviewPage.finish();
      await expect(page).toHaveURL(/checkout-complete\.html$/);
      await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
      await expect(checkoutCompletePage.header.cartBadge).toBeHidden(); // cart emptied
    });
  });

  // TC-CHK-02 — data-driven form validation: each row leaves exactly one required field blank.
  const missingFieldCases: { field: string; info: Partial<CustomerInfo>; error: string }[] = [
    { field: 'first name', info: { ...DEFAULT_CUSTOMER, firstName: '' }, error: CHECKOUT_ERRORS.firstNameRequired },
    { field: 'last name', info: { ...DEFAULT_CUSTOMER, lastName: '' }, error: CHECKOUT_ERRORS.lastNameRequired },
    { field: 'postal code', info: { ...DEFAULT_CUSTOMER, postalCode: '' }, error: CHECKOUT_ERRORS.postalCodeRequired },
  ];

  for (const { field, info, error } of missingFieldCases) {
    test(`TC-CHK-02 checkout is blocked when ${field} is missing`, async ({
      page,
      loggedIn,
      cartPage,
      checkoutInfoPage,
    }) => {
      await loggedIn.addToCart(PRODUCTS.onesie);
      await loggedIn.header.openCart();
      await cartPage.checkout();

      await checkoutInfoPage.submit(info);

      await expect(checkoutInfoPage.errorMessage).toHaveText(error);
      await expect(page).toHaveURL(/checkout-step-one\.html$/);
    });
  }

  test('TC-CHK-03 cancel from the overview keeps the cart', async ({
    page,
    loggedIn,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
  }) => {
    await loggedIn.addToCart(PRODUCTS.backpack, PRODUCTS.onesie);
    await loggedIn.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.submit(DEFAULT_CUSTOMER);

    await checkoutOverviewPage.cancelButton.click();

    await expect(page).toHaveURL(/inventory\.html$/);
    await expect(loggedIn.header.cartBadge).toHaveText('2');
  });

  // TC-CHK-04 — boundary/combination cases for the money calculation.
  const totalsCases: { scenario: string; items: Product[] }[] = [
    { scenario: 'cheapest single item', items: [PRODUCTS.onesie] },
    { scenario: 'two items with the same price', items: [PRODUCTS.boltTShirt, PRODUCTS.redTShirt] },
    { scenario: 'all six items', items: ALL_PRODUCTS },
  ];

  for (const { scenario, items } of totalsCases) {
    test(`TC-CHK-04 totals are correct for ${scenario}`, async ({
      loggedIn,
      cartPage,
      checkoutInfoPage,
      checkoutOverviewPage,
    }) => {
      await loggedIn.addToCart(...items);
      await loggedIn.header.openCart();
      await cartPage.checkout();
      await checkoutInfoPage.submit(DEFAULT_CUSTOMER);

      const displayed = await checkoutOverviewPage.getDisplayedTotals();

      expect(displayed).toEqual(expectedTotals(items));
    });
  }

  test('TC-CHK-05 checkout with an empty cart is blocked @known-defect', async ({ page, loggedIn, cartPage }) => {
    test.info().annotations.push({
      type: 'defect',
      description: 'DEF-07: app allows checkout of an empty cart and places a $0.00 order',
    });
    test.fail(true, 'DEF-07 is open — remove this line once fixed');

    await loggedIn.header.openCart();
    await expect(cartPage.cartItems).toHaveCount(0);

    await cartPage.checkout();

    // Correct business behaviour: shopper stays on the cart (button disabled or error shown).
    await expect(page, 'empty cart must not proceed to checkout').toHaveURL(/cart\.html$/, { timeout: 2_000 });
  });

  test('TC-CHK-06 unicode, apostrophes and long input are accepted', async ({
    page,
    loggedIn,
    cartPage,
    checkoutInfoPage,
  }) => {
    await loggedIn.addToCart(PRODUCTS.bikeLight);
    await loggedIn.header.openCart();
    await cartPage.checkout();

    await checkoutInfoPage.submit({ firstName: 'Zoë', lastName: "O'Brien-Nakamura", postalCode: 'SW1A 1AA-9' });

    await expect(page).toHaveURL(/checkout-step-two\.html$/);
  });
});
