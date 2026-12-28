import semver from 'semver';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

// Install skips LOCAL and OAUTH_ONLY registrations without an error, and always
// takes the current package of a tarball whatever version is asked
export const findDeclaredVersionObstacle = ({
  universalIdentifier,
  declaredVersion,
  applicationRegistration,
}: {
  universalIdentifier: string;
  declaredVersion: string | undefined;
  applicationRegistration: Pick<
    ApplicationRegistrationEntity,
    'name' | 'sourceType' | 'latestAvailableVersion'
  >;
}): string | undefined => {
  const { name, sourceType, latestAvailableVersion } = applicationRegistration;
  const label = `application "${name}" (${universalIdentifier})`;

  switch (sourceType) {
    case ApplicationRegistrationSourceType.LOCAL:
      return `${label} is a development application, apply it from its own source`;
    case ApplicationRegistrationSourceType.OAUTH_ONLY:
      return `${label} is an OAuth client and cannot be declared as installed`;
    case ApplicationRegistrationSourceType.TARBALL:
    case ApplicationRegistrationSourceType.BUNDLED: {
      const isDeclaredVersionAvailable =
        !isDefined(declaredVersion) ||
        !isDefined(latestAvailableVersion) ||
        !isDefined(semver.valid(latestAvailableVersion)) ||
        semver.eq(latestAvailableVersion, declaredVersion);

      return isDeclaredVersionAvailable
        ? undefined
        : `${label} is only available at version ${latestAvailableVersion}, not ${declaredVersion}`;
    }
    case ApplicationRegistrationSourceType.NPM:
      return undefined;
  }
};
