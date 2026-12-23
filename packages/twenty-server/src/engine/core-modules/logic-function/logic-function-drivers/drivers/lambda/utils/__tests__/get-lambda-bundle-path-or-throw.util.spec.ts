import { getLambdaBundlePathOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-bundle-path-or-throw.util';

describe('getLambdaBundlePathOrThrow', () => {
  it.each([32, 64])(
    'accepts a checksum of %i hexadecimal characters',
    (length) => {
      const checksum = 'a1'.repeat(length / 2);

      expect(getLambdaBundlePathOrThrow(checksum)).toBe(
        `functions/${checksum}.mjs`,
      );
    },
  );

  it.each([
    '',
    '[default-checksum]',
    '../index',
    `../${'a'.repeat(32)}`,
    `${'a'.repeat(32)}/../../index`,
    `${'a'.repeat(32)}\n`,
    'A'.repeat(32),
    'a'.repeat(33),
  ])('refuses %j', (checksum) => {
    expect(() => getLambdaBundlePathOrThrow(checksum)).toThrow(
      'Invalid logic function bundle checksum',
    );
  });
});
