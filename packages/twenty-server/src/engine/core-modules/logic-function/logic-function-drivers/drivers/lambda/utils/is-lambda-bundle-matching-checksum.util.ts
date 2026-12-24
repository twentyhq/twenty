import { createHash } from 'crypto';

const SHA256_HEX_LENGTH = 64;

export const isLambdaBundleMatchingChecksum = ({
  bundleCode,
  checksum,
}: {
  bundleCode: string;
  checksum: string;
}): boolean =>
  createHash(checksum.length === SHA256_HEX_LENGTH ? 'sha256' : 'md5')
    .update(bundleCode)
    .digest('hex') === checksum;
