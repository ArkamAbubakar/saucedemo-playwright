import { test, expect } from '../src/fixtures/test';
import { ALL_PRODUCTS, PRODUCTS } from '../src/data/products';
import { SortOption } from '../src/pages/InventoryPage';
import { formatCents } from '../src/utils/price';

/** F2 — Product catalog */
test.describe('Product catalog', () => {
  test('TC-INV-01 catalog shows complete and correct product data', async ({ loggedIn }) => {
    await expect(loggedIn.items).toHaveCount(ALL_PRODUCTS.length);

    // Every card has the required parts.
    for (const item of await loggedIn.items.all()) {
      await expect(item.getByTestId('inventory-item-name')).not.toBeEmpty();
      await expect(item.getByTestId('inventory-item-desc')).not.toBeEmpty();
      await expect(item.locator('img.inventory_item_img')).toBeVisible();
      await expect(item.getByRole('button', { name: 'Add to cart' })).toBeVisible();
    }

    // Names and prices match the reference catalog (order-independent comparison).
    const shown = await loggedIn.getProductNames();
    const prices = await loggedIn.getProductPricesCents();
    const shownCatalog = shown.map((name, i) => ({ name, priceCents: prices[i] }));
    const expectedCatalog = ALL_PRODUCTS.map(({ name, priceCents }) => ({ name, priceCents }));
    expect(shownCatalog).toEqual(expect.arrayContaining(expectedCatalog));
  });

  // TC-INV-02 — data-driven sort check. Expected order is computed, not hard-coded.
  const sortCases: { option: SortOption; label: string; by: 'name' | 'price'; desc: boolean }[] = [
    { option: 'az', label: 'Name (A to Z)', by: 'name', desc: false },
    { option: 'za', label: 'Name (Z to A)', by: 'name', desc: true },
    { option: 'lohi', label: 'Price (low to high)', by: 'price', desc: false },
    { option: 'hilo', label: 'Price (high to low)', by: 'price', desc: true },
  ];

  for (const { option, label, by, desc } of sortCases) {
    test(`TC-INV-02 sorting by ${label}`, async ({ loggedIn }) => {
      await loggedIn.sortBy(option);

      if (by === 'name') {
        const names = await loggedIn.getProductNames();
        const expected = [...names].sort((a, b) => a.localeCompare(b));
        expect(names).toEqual(desc ? expected.reverse() : expected);
      } else {
        const prices = await loggedIn.getProductPricesCents();
        const expected = [...prices].sort((a, b) => a - b);
        expect(prices).toEqual(desc ? expected.reverse() : expected);
      }
    });
  }

  test('TC-INV-03 product detail matches the listing', async ({ page, loggedIn, productDetailPage }) => {
    const product = PRODUCTS.fleeceJacket;
    const card = loggedIn.items.filter({ hasText: product.name });
    const listedDescription = await card.getByTestId('inventory-item-desc').textContent();

    await loggedIn.openProduct(product);

    await expect(page).toHaveURL(/inventory-item\.html\?id=\d+/);
    await expect(productDetailPage.name).toHaveText(product.name);
    await expect(productDetailPage.price).toHaveText(formatCents(product.priceCents));
    await expect(productDetailPage.description).toHaveText(listedDescription ?? '');

    await productDetailPage.backToProducts();
    await expect(loggedIn.inventoryList).toBeVisible();
  });
});
