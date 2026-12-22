import { pickSha512Integrity } from 'src/engine/core-modules/application/application-package/utils/pick-sha512-integrity.util';

const SHA512_INTEGRITY = `sha512-${'A'.repeat(86)}==`;

describe('pickSha512Integrity', () => {
  it('should return a sha512 integrity as it is', () => {
    expect(pickSha512Integrity(SHA512_INTEGRITY)).toBe(SHA512_INTEGRITY);
  });

  it('should pick the sha512 hash among several', () => {
    expect(pickSha512Integrity(`sha1-abc= ${SHA512_INTEGRITY}`)).toBe(
      SHA512_INTEGRITY,
    );
  });

  it.each([undefined, '', 'sha1-abc=', 'sha512-tooshort=='])(
    'should return null for %p',
    (integrity) => {
      expect(pickSha512Integrity(integrity)).toBeNull();
    },
  );
});
