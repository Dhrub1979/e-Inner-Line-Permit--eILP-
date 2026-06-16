import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from 'node:crypto';
import type { ValueTransformer } from 'typeorm';

/**
 * Transparent AES-256-GCM encryption for sensitive columns (e.g. Aadhaar).
 * Stored format: `${ivBase64}:${authTagBase64}:${cipherBase64}`.
 */
const PASSPHRASE =
  process.env.PERMIT_ENCRYPTION_KEY ?? 'dev-insecure-permit-encryption-key';
const KEY = scryptSync(PASSPHRASE, 'eilp-permit-static-salt', 32);

export const encryptedColumnTransformer: ValueTransformer = {
  to(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', KEY, iv);
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return [
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64'),
    ].join(':');
  },

  from(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const parts = value.split(':');
    if (parts.length !== 3) return value;
    const [ivB64, tagB64, dataB64] = parts;
    try {
      const decipher = createDecipheriv(
        'aes-256-gcm',
        KEY,
        Buffer.from(ivB64, 'base64'),
      );
      decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataB64, 'base64')),
        decipher.final(),
      ]);
      return decrypted.toString('utf8');
    } catch {
      return value;
    }
  },
};
