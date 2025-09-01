import * as crypto from 'crypto';

export class CryptoUtils {
  static generateId(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  static hash(data: string, algorithm: string = 'sha256'): string {
    return crypto.createHash(algorithm).update(data).digest('hex');
  }

  static generateToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('base64url');
  }

  static compareHash(data: string, hash: string, algorithm: string = 'sha256'): boolean {
    const dataHash = this.hash(data, algorithm);
    return crypto.timingSafeEqual(Buffer.from(dataHash), Buffer.from(hash));
  }
}