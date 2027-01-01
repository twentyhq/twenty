import { isDefined } from 'twenty-shared/utils';

const SHA512_INTEGRITY_PATTERN = /^sha512-[A-Za-z0-9+/]{86}==$/;

// A registry may list several hashes for one artifact, separated by spaces
export const pickSha512Integrity = (
  integrity: string | undefined,
): string | null => {
  if (!isDefined(integrity)) {
    return null;
  }

  return (
    integrity
      .split(/\s+/)
      .find((hash) => SHA512_INTEGRITY_PATTERN.test(hash)) ?? null
  );
};
