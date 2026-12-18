import { Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { TestConfig } from '../../config/TestConfig';

export class ProjectPage extends BasePage {
  readonly pageUrl = `${TestConfig.getBaseUrl()}/projects`;

  constructor(page: Page) {
    super(page);
  }
}
