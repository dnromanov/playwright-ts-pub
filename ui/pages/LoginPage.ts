import { Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { TestConfig } from '../../config/TestConfig';
import { TestUser } from '../../config/TestUsers';

export class LoginPage extends BasePage {
  readonly pageUrl = TestConfig.getBaseUrl();

  private readonly loginWithSsoButton = this.page.getByRole('button', {
    name: 'logo Log in with SSO',
  });

  private readonly loginButton = this.page.getByRole('button', {
    name: 'Log in',
  });

  private readonly emailTextField = this.page.getByRole('textbox', {
    name: 'Email',
  });

  private readonly passwordTextField = this.page.getByRole('textbox', {
    name: 'Password',
  });

  constructor(page: Page) {
    super(page);
  }

  async logIn(user: TestUser): Promise<void> {
    await this.loginWithSsoButton.click();
    await this.emailTextField.fill(user.email);
    await this.passwordTextField.fill(user.password);
    await this.loginButton.click();
  }
}
