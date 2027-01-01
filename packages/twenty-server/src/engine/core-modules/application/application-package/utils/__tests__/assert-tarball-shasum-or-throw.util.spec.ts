import { createHash } from 'crypto';

import { assertTarballShasumOrThrow } from 'src/engine/core-modules/application/application-package/utils/assert-tarball-shasum-or-throw.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

const TARBALL = Buffer.from('tarball contents');
const TARBALL_SHASUM = createHash('sha1').update(TARBALL).digest('hex');
const PACKAGE_REFERENCE = '@test/app@1.0.0';

describe('assertTarballShasumOrThrow', () => {
  it.each([TARBALL_SHASUM, TARBALL_SHASUM.toUpperCase()])(
    'should accept a tarball that matches the shasum %s',
    (expectedShasum) => {
      expect(() =>
        assertTarballShasumOrThrow({
          tarball: TARBALL,
          expectedShasum,
          packageReference: PACKAGE_REFERENCE,
        }),
      ).not.toThrow();
    },
  );

  it('should throw for a tarball that differs by one byte', () => {
    expect(() =>
      assertTarballShasumOrThrow({
        tarball: Buffer.from('tarball contentS'),
        expectedShasum: TARBALL_SHASUM,
        packageReference: PACKAGE_REFERENCE,
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
        message: expect.stringContaining(PACKAGE_REFERENCE),
      }),
    );
  });
});
