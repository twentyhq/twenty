import { createHash } from 'crypto';

import { assertTarballIntegrityOrThrow } from 'src/engine/core-modules/application/application-package/utils/assert-tarball-integrity-or-throw.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

const TARBALL = Buffer.from('tarball contents');
const TARBALL_INTEGRITY = `sha512-${createHash('sha512').update(TARBALL).digest('base64')}`;
const PACKAGE_REFERENCE = '@test/app@1.0.0';

describe('assertTarballIntegrityOrThrow', () => {
  it('should accept a tarball that matches the expected integrity', () => {
    expect(() =>
      assertTarballIntegrityOrThrow({
        tarball: TARBALL,
        expectedIntegrity: TARBALL_INTEGRITY,
        packageReference: PACKAGE_REFERENCE,
      }),
    ).not.toThrow();
  });

  it('should throw for a tarball that differs by one byte', () => {
    expect(() =>
      assertTarballIntegrityOrThrow({
        tarball: Buffer.from('tarball contentS'),
        expectedIntegrity: TARBALL_INTEGRITY,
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
