import { createHash } from 'crypto';

import { msg } from '@lingui/core/macro';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const assertTarballShasumOrThrow = ({
  tarball,
  expectedShasum,
  packageReference,
}: {
  tarball: Buffer;
  expectedShasum: string;
  packageReference: string;
}): void => {
  const tarballShasum = createHash('sha1').update(tarball).digest('hex');

  if (tarballShasum !== expectedShasum.toLowerCase()) {
    throw new ApplicationException(
      `Downloaded tarball of ${packageReference} has shasum ${tarballShasum} but ${expectedShasum} was expected`,
      ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      {
        userFriendlyMessage: msg`The downloaded application package does not match its published checksum, so it was not installed.`,
      },
    );
  }
};
