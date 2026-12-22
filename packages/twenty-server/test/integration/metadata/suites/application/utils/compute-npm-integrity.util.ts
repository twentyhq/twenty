import { createHash } from 'crypto';

export const computeNpmIntegrity = (contents: Buffer | string): string =>
  `sha512-${createHash('sha512').update(contents).digest('base64')}`;
