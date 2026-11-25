import { test, expect } from '../src/fixtures/test';
import { PRODUCTS } from '../src/data/products';
import { formatCents } from '../src/utils/price';

/** F3 — Shopping cart */
test.describe('Shopping cart', () => {
  test('TC-CART-01 badge and cart contents match the items added @smoke', async ({ loggedIn, cartPage }) => {
    const selection = [PRODUCTS.backpack, PRODUCTS.onesie, PRODUCTS.redTShirt];

    await loggedIn.addToCart(...selection);
    await expect(loggedIn.header.cartBadge).toHaveText(String(selection.length));

    await loggedIn.header.openCart();

    await expect(cartPage.cartItems).toHaveCount(selection.length);
    await expect(cartPage.itemNames).toHaveText(selection.map((p) => p.name));
    await expect(cartPage.itemPrices).toHaveText(selection.map((p) => formatCents(p.priceCents)));
    await expect(cartPage.itemQuantities).toHaveText(selection.map(() => '1'));
  });

  test('TC-CART-02 removing items updates the badge and hides it at zero', async ({ loggedIn, cartPage }) => {
    await loggedIn.addToCart(PRODUCTS.backpack, PRODUCTS.bikeLight);
    await expect(loggedIn.header.cartBadge).toHaveText('2');

    // Remove from the inventory page…
    await loggedIn.removeFromCart(PRODUCTS.backpack);
    await expect(loggedIn.header.cartBadge).toHaveText('1');
    await expect(loggedIn.addToCartButton(PRODUCTS.backpack)).toBeVisible();

    // …and the last one from the cart page (boundary: 1 -> 0).
    await loggedIn.header.openCart();
    await cartPage.removeItem(PRODUCTS.bikeLight);

    await expect(cartPage.cartItems).toHaveCount(0);
    await expect(cartPage.header.cartBadge).toBeHidden();
  });

  test('TC-CART-03 cart survives navigation and page reload', async ({ page, loggedIn, productDetailPage, cartPage }) => {
    await loggedIn.addToCart(PRODUCTS.boltTShirt, PRODUCTS.fleeceJacket);

    await loggedIn.openProduct(PRODUCTS.onesie);
    await productDetailPage.backToProducts();
    await page.reload();

    await expect(loggedIn.header.cartBadge).toHaveText('2');
    await loggedIn.header.openCart();
    await expect(cartPage.itemNames).toHaveText([PRODUCTS.boltTShirt.name, PRODUCTS.fleeceJacket.name]);
  });

  test('TC-CART-04 Reset App State empties the cart', async ({ loggedIn, cartPage }) => {
    await loggedIn.addToCart(PRODUCTS.backpack, PRODUCTS.onesie);
    await expect(loggedIn.header.cartBadge).toHaveText('2');

    await loggedIn.header.resetAppState();

    await expect(loggedIn.header.cartBadge).toBeHidden();
    await loggedIn.header.openCart();
    await expect(cartPage.cartItems).toHaveCount(0);
  });
});
