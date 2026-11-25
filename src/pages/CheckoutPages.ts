import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { CustomerInfo } from '../data/users';
import { OrderTotals, parsePriceToCents } from '../utils/price';

/** Step 1 — "Checkout: Your Information" */
export class CheckoutInfoPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';

  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.cancelButton = page.getByTestId('cancel');
    this.errorMessage = page.getByTestId('error');
  }

  /** Fills only non-empty fields, so validation cases can leave one blank. */
  async fillCustomerInfo(info: Partial<CustomerInfo>): Promise<void> {
    if (info.firstName) await this.firstNameInput.fill(info.firstName);
    if (info.lastName) await this.lastNameInput.fill(info.lastName);
    if (info.postalCode) await this.postalCodeInput.fill(info.postalCode);
  }

  async submit(info: Partial<CustomerInfo>): Promise<void> {
    await this.fillCustomerInfo(info);
    await this.continueButton.click();
  }
}

/** Step 2 — "Checkout: Overview" */
export class CheckoutOverviewPage extends BasePage {
  protected readonly path = '/checkout-step-two.html';

  readonly itemNames: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    super(page);
    this.itemNames = page.getByTestId('inventory-item-name');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
    this.cancelButton = page.getByTestId('cancel');
  }

  /** Reads the three money labels from the UI, as integer cents. */
  async getDisplayedTotals(): Promise<OrderTotals> {
    const [subtotal, tax, total] = await Promise.all([
      this.subtotalLabel.textContent(),
      this.taxLabel.textContent(),
      this.totalLabel.textContent(),
    ]);
    return {
      itemTotalCents: parsePriceToCents(subtotal ?? ''),
      taxCents: parsePriceToCents(tax ?? ''),
      totalCents: parsePriceToCents(total ?? ''),
    };
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}

/** Step 3 — "Checkout: Complete!" */
export class CheckoutCompletePage extends BasePage {
  protected readonly path = '/checkout-complete.html';

  readonly completeHeader: Locator;
  readonly backHomeButton: Locator;

  constructor(page: Page) {
    super(page);
    this.completeHeader = page.getByTestId('complete-header');
    this.backHomeButton = page.getByTestId('back-to-products');
  }
}
