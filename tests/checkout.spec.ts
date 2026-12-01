import { test, expect } from '../src/fixtures/test';
import { CHECKOUT_ERRORS, CustomerInfo, DEFAULT_CUSTOMER } from '../src/data/users';
import { PRODUCTS, ALL_PRODUCTS, Product } from '../src/data/products';
import { expectedTotals, formatCents } from '../src/utils/price';

/** F4 — Checkout (revenue path) */
test.describe('Checkout', () => {
  // TC-CHK-01
    // TC-CHK-01: full purchase with correct totals
  test('TC-CHK-01 end-to-end purchase with correct totals @smoke', async ({
    loggedIn, cartPage, checkoutInfoPage,
    checkoutOverviewPage, checkoutCompletePage,
  }) => {
    const items = [PRODUCTS.backpack, PRODUCTS.bikeLight];
    const expected = expectedTotals(items); // from my price list

    await loggedIn.addToCart(...items);
    await loggedIn.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.submit(DEFAULT_CUSTOMER);

    const o = checkoutOverviewPage;
    await expect(o.itemNames).toHaveText(items.map((p) => p.name));
    await expect(o.subtotalLabel)
      .toContainText(formatCents(expected.itemTotalCents));
    await expect(o.taxLabel).toContainText(formatCents(expected.taxCents));
    await expect(o.totalLabel)
      .toContainText(formatCents(expected.totalCents));

    await o.finish();
    await expect(checkoutCompletePage.completeHeader)
      .toHaveText('Thank you for your order!');
    await expect(checkoutCompletePage.header.cartBadge).toBeHidden();
  });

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
