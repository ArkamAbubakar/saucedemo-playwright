import { Locator, Page } from '@playwright/test';
import { HeaderComponent } from './components/HeaderComponent';

/**
 * Shared behaviour for every authenticated page: the header (menu + cart badge)
 * and the secondary page title.
 */
export abstract class BasePage {
  readonly header: HeaderComponent;
  readonly title: Locator;

  /** Relative path of the page, used by goto(). */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.title = page.getByTestId('title');
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }
}
