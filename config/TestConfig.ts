import * as fs from 'fs';
import * as path from 'path';

/**
 * Centralized test configuration driven by environment variables and config.properties.
 *
 * Priority: environment variable ({@code API_BASE_URL}) &gt; {@code config.properties} &gt; default.
 */
export class TestConfig {
  private static readonly fileDefaults = TestConfig.loadFileDefaults();

  static getBrowser(): string {
    return this.resolve('browser', 'BROWSER', 'chrome');
  }

  static getBaseUrl(): string {
    return this.resolve('base.url', 'BASE_URL', 'https://app.example.test');
  }

  static getApiBaseUrl(): string {
    return this.resolve('api.base.url', 'API_BASE_URL', 'https://api.example.test');
  }

  static getAuthServerUrl(): string {
    return this.trimTrailingSlash(
      this.resolve('auth.server.url', 'AUTH_SERVER_URL', 'https://auth.example.test'),
    );
  }

  static getOauthClientId(): string {
    return this.resolve('oauth.client.id', 'OAUTH_CLIENT_ID', 'YOUR_OAUTH_CLIENT_ID');
  }

  static getOauthRedirectUri(): string {
    return this.resolve('oauth.redirect.uri', 'OAUTH_REDIRECT_URI', this.getBaseUrl());
  }

  static getOauthScope(): string {
    return this.resolve(
      'oauth.scope',
      'OAUTH_SCOPE',
      'offline_access openid email profile roles test_track:api',
    );
  }

  static getAdminName(): string {
    return this.resolve('admin.name', 'ADMIN_NAME', 'Example Admin');
  }

  static getAdminEmail(): string {
    return this.resolve('admin.email', 'ADMIN_EMAIL', 'admin@example.test');
  }

  static getAdminPassword(): string {
    return this.resolve('admin.password', 'ADMIN_PASSWORD', '');
  }

  static getManagerName(): string {
    return this.resolve('manager.name', 'MANAGER_NAME', 'Example Manager');
  }

  static getManagerEmail(): string {
    return this.resolve('manager.email', 'MANAGER_EMAIL', 'manager@example.test');
  }

  static getManagerPassword(): string {
    return this.resolve('manager.password', 'MANAGER_PASSWORD', '');
  }

  static getUserName(): string {
    return this.resolve('user.name', 'USER_NAME', 'Example User');
  }

  static getUserEmail(): string {
    return this.resolve('user.email', 'USER_EMAIL', 'user@example.test');
  }

  static getUserPassword(): string {
    return this.resolve('user.password', 'USER_PASSWORD', '');
  }

  static getViewerName(): string {
    return this.resolve('viewer.name', 'VIEWER_NAME', 'Example Viewer');
  }

  static getViewerEmail(): string {
    return this.resolve(
      'viewer.email',
      'VIEWER_EMAIL',
      'viewer@example.test',
    );
  }

  static getViewerPassword(): string {
    return this.resolve('viewer.password', 'VIEWER_PASSWORD', '');
  }

  static getApiPageSize(): number {
    return Number.parseInt(this.resolve('api.page.size', 'API_PAGE_SIZE', '100'), 10);
  }

  static isHeadless(): boolean {
    return this.resolve('headless', 'HEADLESS', 'false') === 'true';
  }

  static getRemoteUrl(): string {
    return this.resolve('remote.url', 'REMOTE_URL', '');
  }

  static getTimeoutMs(): number {
    return Number.parseInt(this.resolve('timeout.ms', 'TIMEOUT_MS', '10000'), 10);
  }

  static getWindowSize(): string {
    return this.resolve('window.size', 'WINDOW_SIZE', '1920x1080');
  }

  static getViewport(): { width: number; height: number } {
    const raw = this.getWindowSize();
    const [widthPart, heightPart] = raw.split('x');
    const width = Number.parseInt(widthPart ?? '', 10);
    const height = Number.parseInt(heightPart ?? '', 10);
    return {
      width: Number.isFinite(width) && width > 0 ? width : 1920,
      height: Number.isFinite(height) && height > 0 ? height : 1080,
    };
  }

  static getThreadCount(): number {
    return Number.parseInt(this.resolve('thread.count', 'THREAD_COUNT', '1'), 10);
  }

  static getEnvironment(): string {
    return this.resolve('env', 'ENV', 'local');
  }

  static getSuiteName(): string {
    return this.resolve('suite.name', 'SUITE_NAME', 'default');
  }

  static resolve(fileKey: string, envKey: string, defaultValue: string): string {
    const envValue = process.env[envKey];
    if (envValue !== undefined && envValue.trim() !== '') {
      return envValue.trim();
    }

    const fileValue = this.fileDefaults[fileKey];
    if (fileValue !== undefined && fileValue.trim() !== '') {
      return fileValue.trim();
    }

    return defaultValue;
  }

  private static loadFileDefaults(): Record<string, string> {
    const candidates = [
      path.resolve(process.cwd(), 'config.properties'),
      path.resolve(__dirname, '..', 'config.properties'),
    ];

    for (const filePath of candidates) {
      if (!fs.existsSync(filePath)) {
        continue;
      }

      const properties: Record<string, string> = {};
      const content = fs.readFileSync(filePath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
          continue;
        }
        const separator = trimmed.indexOf('=');
        const key = trimmed.slice(0, separator).trim();
        const value = trimmed.slice(separator + 1).trim();
        properties[key] = value;
      }
      return properties;
    }

    return {};
  }

  private static trimTrailingSlash(value: string): string {
    return value.endsWith('/') ? value.slice(0, -1) : value;
  }
}
