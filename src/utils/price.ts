import { Product, TAX_RATE } from '../data/products';

/**
 * Money helpers. All arithmetic is done in integer cents to avoid
 * floating-point errors such as 0.1 + 0.2 = 0.30000000000000004.
 */

/** "$29.99" -> 2999 ; also tolerates "Item total: $29.99" */
export function parsePriceToCents(text: string): number {
  const match = text.match(/\$(\d+(?:\.\d{1,2})?)/);
  if (!match) {
    throw new Error(`Could not find a $ amount in "${text}"`);
  }
  return Math.round(parseFloat(match[1]) * 100);
}

/** 2999 -> "$29.99" */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export interface OrderTotals {
  itemTotalCents: number;
  taxCents: number;
  totalCents: number;
}

/** Expected order totals for a set of products, computed from the reference catalog. */
export function expectedTotals(products: readonly Product[]): OrderTotals {
  const itemTotalCents = products.reduce((sum, p) => sum + p.priceCents, 0);
  const taxCents = Math.round(itemTotalCents * TAX_RATE);
  return { itemTotalCents, taxCents, totalCents: itemTotalCents + taxCents };
}
