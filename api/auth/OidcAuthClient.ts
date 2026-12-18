import { request as playwrightRequest, APIRequestContext, APIResponse } from '@playwright/test';
import { TestConfig } from '../../config/TestConfig';
import { ApiAuthContext } from './ApiAuthContext';
import { OidcTokenResponse } from './entity/OidcTokenResponse';
import { PkceUtil } from './PkceUtil';

/**
 * SSO login flow: Authorization Code with PKCE against the Identity Server used by TestTrack.
 */
export class OidcAuthClient {
  private static readonly VERIFICATION_TOKEN_PATTERN =
    /name="__RequestVerificationToken"[^>]*value="([^"]+)"/;

  async loginWithSso(email: string, password: string): Promise<OidcTokenResponse> {
    const pkce = PkceUtil.createChallenge();
    const state = PkceUtil.generateVerifier();
    const nonce = PkceUtil.generateVerifier();

    const context = await playwrightRequest.newContext({
      ignoreHTTPSErrors: true,
    });

    try {
      const loginPageUrl = await this.followAuthorizeRedirect(context, pkce.challenge, state, nonce);
      const antiForgeryToken = this.extractVerificationToken(
        await this.fetchLoginPage(context, loginPageUrl),
      );

      const callbackUrl = await this.submitLoginForm(
        context,
        loginPageUrl,
        email,
        password,
        antiForgeryToken,
      );
      const authorizationCode = this.extractAuthorizationCode(callbackUrl);

      return this.storeToken(
        await this.exchangeCodeForToken(context, authorizationCode, pkce.verifier),
      );
    } finally {
      await context.dispose();
    }
  }

  private storeToken(tokens: OidcTokenResponse): OidcTokenResponse {
    ApiAuthContext.setAccessToken(tokens.accessToken);
    return tokens;
  }

  private async followAuthorizeRedirect(
    context: APIRequestContext,
    codeChallenge: string,
    state: string,
    nonce: string,
  ): Promise<string> {
    const response = await context.get(`${TestConfig.getAuthServerUrl()}/connect/authorize`, {
      params: {
        client_id: TestConfig.getOauthClientId(),
        redirect_uri: TestConfig.getOauthRedirectUri(),
        response_type: 'code',
        scope: TestConfig.getOauthScope(),
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        state,
        nonce,
      },
      maxRedirects: 0,
    });

    if (response.status() !== 302) {
      throw new Error(
        `Expected redirect from authorize endpoint, got HTTP ${response.status()}. Response: ${await response.text()}`,
      );
    }

    const location = this.resolveLocation(response);
    console.info(`SSO authorize redirected to ${location}`);
    return location;
  }

  private async fetchLoginPage(context: APIRequestContext, loginPageUrl: string): Promise<string> {
    const response = await this.getAbsoluteUrl(context, loginPageUrl, true);

    if (response.status() !== 200) {
      throw new Error(`Failed to load SSO login page, HTTP ${response.status()}`);
    }

    return response.text();
  }

  private extractVerificationToken(loginPageHtml: string): string {
    const match = OidcAuthClient.VERIFICATION_TOKEN_PATTERN.exec(loginPageHtml);
    if (!match) {
      throw new Error('Anti-forgery token was not found on the SSO login page');
    }
    return match[1];
  }

  private async submitLoginForm(
    context: APIRequestContext,
    loginPageUrl: string,
    email: string,
    password: string,
    antiForgeryToken: string,
  ): Promise<string> {
    const loginResponse = await context.post(loginPageUrl, {
      form: {
        'Input.Email': email,
        'Input.Password': password,
        'Input.RememberMe': 'false',
        __RequestVerificationToken: antiForgeryToken,
      },
      headers: {
        Referer: loginPageUrl,
      },
      maxRedirects: 0,
    });

    if (loginResponse.status() !== 302 && loginResponse.status() !== 303) {
      await this.throwLoginError(loginResponse);
    }

    let currentUrl = this.toAbsoluteUrl(this.resolveLocation(loginResponse));
    console.info(`SSO login form accepted, following ${currentUrl}`);

    for (let attempt = 0; attempt < 10; attempt++) {
      const response = await this.getAbsoluteUrl(context, currentUrl, false);

      if (this.isAuthorizationCallback(response)) {
        return this.resolveLocation(response);
      }

      if (response.status() === 302 || response.status() === 303) {
        currentUrl = this.toAbsoluteUrl(this.resolveLocation(response));
        console.info(`SSO redirect ${currentUrl}`);
        continue;
      }

      throw new Error(
        `Unexpected SSO login response: HTTP ${response.status()}. Response: ${await response.text()}`,
      );
    }

    throw new Error('SSO login exceeded redirect limit');
  }

  private async throwLoginError(response: APIResponse): Promise<never> {
    const body = await response.text();
    if (response.status() === 200 && body.includes('Input.Email')) {
      throw new Error('SSO login failed: invalid credentials or login form was returned again');
    }

    throw new Error(
      `SSO login form submission failed with HTTP ${response.status()}. Response: ${body}`,
    );
  }

  private isAuthorizationCallback(response: APIResponse): boolean {
    if (response.status() !== 302 && response.status() !== 303) {
      return false;
    }

    const location = this.resolveLocation(response);
    return location.startsWith(TestConfig.getOauthRedirectUri()) && location.includes('code=');
  }

  private extractAuthorizationCode(callbackUrl: string): string {
    const uri = new URL(callbackUrl);
    const code = uri.searchParams.get('code');
    if (!code) {
      throw new Error('Authorization code was not found in callback URL');
    }
    return code;
  }

  private async exchangeCodeForToken(
    context: APIRequestContext,
    authorizationCode: string,
    codeVerifier: string,
  ): Promise<OidcTokenResponse> {
    console.info(`POST ${TestConfig.getAuthServerUrl()}/connect/token`);
    const response = await context.post(`${TestConfig.getAuthServerUrl()}/connect/token`, {
      form: {
        grant_type: 'authorization_code',
        client_id: TestConfig.getOauthClientId(),
        code: authorizationCode,
        redirect_uri: TestConfig.getOauthRedirectUri(),
        code_verifier: codeVerifier,
      },
    });

    if (response.status() !== 200) {
      throw new Error(
        `Token exchange failed with HTTP ${response.status()}. Response: ${await response.text()}`,
      );
    }

    return Object.assign(new OidcTokenResponse(), await response.json());
  }

  private async getAbsoluteUrl(
    context: APIRequestContext,
    url: string,
    followRedirects: boolean,
  ): Promise<APIResponse> {
    return context.get(url, {
      maxRedirects: followRedirects ? undefined : 0,
    });
  }

  private resolveLocation(response: APIResponse): string {
    const location = response.headers()['location'];
    if (!location || location.trim() === '') {
      throw new Error('Redirect response does not contain a Location header');
    }

    if (location.startsWith('http://') || location.startsWith('https://')) {
      return location;
    }

    return new URL(location, TestConfig.getAuthServerUrl()).toString();
  }

  private toAbsoluteUrl(url: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return new URL(url, TestConfig.getAuthServerUrl()).toString();
  }
}
