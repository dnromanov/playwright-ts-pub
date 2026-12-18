import { createHash, randomBytes } from 'crypto';

export interface PkceChallenge {
  verifier: string;
  challenge: string;
}

export class PkceUtil {
  static createChallenge(): PkceChallenge {
    const verifier = this.generateVerifier();
    return {
      verifier,
      challenge: this.toCodeChallenge(verifier),
    };
  }

  static generateVerifier(): string {
    return randomBytes(32).toString('base64url');
  }

  static toCodeChallenge(verifier: string): string {
    return createHash('sha256').update(verifier, 'ascii').digest('base64url');
  }
}
