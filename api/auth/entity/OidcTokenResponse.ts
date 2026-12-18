import { BaseEntity } from '../../entity/BaseEntity';

export class OidcTokenResponse extends BaseEntity {
  access_token?: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
  token_type?: string;

  get accessToken(): string | undefined {
    return this.access_token;
  }

  set accessToken(value: string | undefined) {
    this.access_token = value;
  }

  get refreshToken(): string | undefined {
    return this.refresh_token;
  }

  set refreshToken(value: string | undefined) {
    this.refresh_token = value;
  }

  get idToken(): string | undefined {
    return this.id_token;
  }

  set idToken(value: string | undefined) {
    this.id_token = value;
  }

  get expiresIn(): number | undefined {
    return this.expires_in;
  }

  set expiresIn(value: number | undefined) {
    this.expires_in = value;
  }

  get tokenType(): string | undefined {
    return this.token_type;
  }

  set tokenType(value: string | undefined) {
    this.token_type = value;
  }
}
