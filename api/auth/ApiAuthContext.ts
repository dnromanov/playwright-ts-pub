/**
 * Process-scoped storage for the current API access token.
 */
export class ApiAuthContext {
  private static accessToken: string | undefined;

  private constructor() {}

  static setAccessToken(accessToken: string | undefined): void {
    if (!accessToken || accessToken.trim() === '') {
      this.clear();
      return;
    }
    this.accessToken = accessToken;
  }

  static async getAccessToken(): Promise<string> {
    if (!this.hasAccessToken()) {
      const { OidcAuthClient } = await import('./OidcAuthClient');
      const { getUserByRole } = await import('../../config/TestUsers');
      const admin = getUserByRole('Admin');
      await new OidcAuthClient().loginWithSso(admin.email, admin.password);
    }
    return this.accessToken!;
  }

  static hasAccessToken(): boolean {
    return !!this.accessToken && this.accessToken.trim() !== '';
  }

  static clear(): void {
    this.accessToken = undefined;
  }
}
