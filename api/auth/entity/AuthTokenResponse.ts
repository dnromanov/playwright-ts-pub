import { BaseEntity } from '../../entity/BaseEntity';

export class AuthTokenResponse extends BaseEntity {
  token?: string;
  refreshToken?: string;
  expiresAt?: number;
  refreshTokenExpiresAt?: number;
}
