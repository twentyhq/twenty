import { createHash } from 'crypto';

import { isLambdaBundleMatchingChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-bundle-matching-checksum.util';

const BUNDLE_CODE = 'export const main = () => 1;';

describe('isLambdaBundleMatchingChecksum', () => {
  it.each(['md5', 'sha256'])('recognizes the %s of the bundle', (algorithm) => {
    const checksum = createHash(algorithm).update(BUNDLE_CODE).digest('hex');

    expect(
      isLambdaBundleMatchingChecksum({ bundleCode: BUNDLE_CODE, checksum }),
    ).toBe(true);
    expect(
      isLambdaBundleMatchingChecksum({
        bundleCode: 'export const main = () => 2;',
        checksum,
      }),
    ).toBe(false);
  });
});
