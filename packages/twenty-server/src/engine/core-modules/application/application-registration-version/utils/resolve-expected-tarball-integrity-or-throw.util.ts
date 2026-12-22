import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const resolveExpectedTarballIntegrityOrThrow = ({
  recordedIntegrity,
  registryIntegrity,
  packageReference,
}: {
  recordedIntegrity: string | null | undefined;
  registryIntegrity: string | null;
  packageReference: string;
}): string => {
  if (
    isDefined(recordedIntegrity) &&
    isDefined(registryIntegrity) &&
    recordedIntegrity !== registryIntegrity
  ) {
    throw new ApplicationException(
      `Registry announces integrity ${registryIntegrity} for ${packageReference} but ${recordedIntegrity} was recorded for it`,
      ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      {
        userFriendlyMessage: msg`This application version was changed on its registry after it was first seen, so it was not installed.`,
      },
    );
  }

  const expectedIntegrity = recordedIntegrity ?? registryIntegrity;

  if (!isDefined(expectedIntegrity)) {
    throw new ApplicationException(
      `Registry gave no sha512 integrity for ${packageReference}`,
      ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
    );
  }

  return expectedIntegrity;
};
