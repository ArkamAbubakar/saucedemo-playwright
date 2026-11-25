/**
 * Reference catalog — the test oracle.
 * Expected prices/totals are computed from THIS data, never read back from the UI,
 * so a calculation or pricing bug in the app cannot "agree with itself".
 */
export interface Product {
  /** id the app stores in localStorage "cart-contents" */
  id: number;
  /** slug used in data-test ids, e.g. add-to-cart-<slug> */
  slug: string;
  name: string;
  priceCents: number;
}

export const PRODUCTS = {
  backpack: { id: 4, slug: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', priceCents: 2999 },
  bikeLight: { id: 0, slug: 'sauce-labs-bike-light', name: 'Sauce Labs Bike Light', priceCents: 999 },
  boltTShirt: { id: 1, slug: 'sauce-labs-bolt-t-shirt', name: 'Sauce Labs Bolt T-Shirt', priceCents: 1599 },
  fleeceJacket: { id: 5, slug: 'sauce-labs-fleece-jacket', name: 'Sauce Labs Fleece Jacket', priceCents: 4999 },
  onesie: { id: 2, slug: 'sauce-labs-onesie', name: 'Sauce Labs Onesie', priceCents: 799 },
  redTShirt: {
    id: 3,
    slug: 'test.allthethings()-t-shirt-(red)',
    name: 'Test.allTheThings() T-Shirt (Red)',
    priceCents: 1599,
  },
} as const satisfies Record<string, Product>;

export const ALL_PRODUCTS: Product[] = Object.values(PRODUCTS);

/** Sales tax applied by the store at checkout. */
export const TAX_RATE = 0.08;
