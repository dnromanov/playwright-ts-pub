import { Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { TestConfig } from '../../config/TestConfig';

export class UsersListPage extends BasePage {
  readonly pageUrl = `${TestConfig.getBaseUrl()}/admin/users`;

  constructor(page: Page) {
    super(page);
  }
}
