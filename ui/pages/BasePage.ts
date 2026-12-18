import { Page, Locator, expect } from '@playwright/test';

export abstract class BasePage {
  abstract readonly pageUrl: string;

  constructor(protected readonly page: Page) {}

  async open(): Promise<void> {
    await this.goto(this.pageUrl);
  }

  async goto(path = '/'): Promise<void> {
    await this.page.goto(path);
  }

  async expectToBeOnPage(): Promise<void> {
    await expect(this.page).toHaveURL(this.pageUrl);
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }

  protected locator(selector: string): Locator {
    return this.page.locator(selector);
  }
}
