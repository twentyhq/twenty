import { createHash } from 'crypto';

export const computeTarballIntegrity = (tarball: Buffer): string =>
  `sha512-${createHash('sha512').update(tarball).digest('base64')}`;
