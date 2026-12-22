import { createHash } from 'crypto';

import { msg } from '@lingui/core/macro';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const assertTarballIntegrityOrThrow = ({
  tarball,
  expectedIntegrity,
  packageReference,
}: {
  tarball: Buffer;
  expectedIntegrity: string;
  packageReference: string;
}): void => {
  const tarballIntegrity = `sha512-${createHash('sha512').update(tarball).digest('base64')}`;

  if (tarballIntegrity !== expectedIntegrity) {
    throw new ApplicationException(
      `Downloaded tarball of ${packageReference} has integrity ${tarballIntegrity} but ${expectedIntegrity} was expected`,
      ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      {
        userFriendlyMessage: msg`The downloaded application package does not match its published checksum, so it was not installed.`,
      },
    );
  }
};
