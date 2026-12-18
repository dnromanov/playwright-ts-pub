import { request as playwrightRequest, APIRequestContext, APIResponse } from '@playwright/test';
import { TestConfig } from '../../config/TestConfig';
import { ApiAuthContext } from './ApiAuthContext';
import { AuthTokenResponse } from './entity/AuthTokenResponse';
import { SignInRequest } from './entity/SignInRequest';

/**
 * Direct TestTrack sign-in API used by the login form (non-SSO path).
 */
export class AuthApi {
  private static readonly SIGN_IN_PATH = '/api/v1/auth/sign-in';
  private static readonly REFRESH_PATH = '/api/v1/auth/refresh';

  async signIn(username: string, password: string): Promise<AuthTokenResponse>;
  async signIn(requestBody: SignInRequest): Promise<AuthTokenResponse>;
  async signIn(
    usernameOrRequest: string | SignInRequest,
    password?: string,
  ): Promise<AuthTokenResponse> {
    const body =
      typeof usernameOrRequest === 'string'
        ? new SignInRequest(usernameOrRequest, password ?? '')
        : usernameOrRequest;

    console.info(`POST ${TestConfig.getApiBaseUrl()}${AuthApi.SIGN_IN_PATH}`);
    const context = await this.createContext();
    try {
      const response = await context.post(AuthApi.SIGN_IN_PATH, {
        data: JSON.parse(body.toJson()),
      });
      await this.assertStatus(response, 200);
      const tokenResponse = Object.assign(new AuthTokenResponse(), await response.json());
      ApiAuthContext.setAccessToken(tokenResponse.token);
      return tokenResponse;
    } finally {
      await context.dispose();
    }
  }

  async refreshToken(refreshToken: string): Promise<AuthTokenResponse> {
    console.info(`POST ${TestConfig.getApiBaseUrl()}${AuthApi.REFRESH_PATH}`);
    const context = await this.createContext();
    try {
      const response = await context.post(AuthApi.REFRESH_PATH, {
        data: refreshToken,
      });
      await this.assertStatus(response, 200);
      const tokenResponse = Object.assign(new AuthTokenResponse(), await response.json());
      ApiAuthContext.setAccessToken(tokenResponse.token);
      return tokenResponse;
    } finally {
      await context.dispose();
    }
  }

  private async createContext(): Promise<APIRequestContext> {
    return playwrightRequest.newContext({
      baseURL: TestConfig.getApiBaseUrl(),
      extraHTTPHeaders: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      ignoreHTTPSErrors: true,
    });
  }

  private async assertStatus(response: APIResponse, expected: number): Promise<void> {
    if (response.status() !== expected) {
      throw new Error(
        `Expected HTTP ${expected}, got ${response.status()}. Response: ${await response.text()}`,
      );
    }
  }
}
