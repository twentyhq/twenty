import semver from 'semver';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type DeclaredApplicationComparison } from 'src/engine/core-modules/application/application-manifest/types/declared-application-comparison.type';
import { type DeclaredInstalledApplication } from 'src/engine/core-modules/application/types/declared-installed-application.type';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

// An install sets the version last, and only a sync sets the one of a development application
const hasCompletedInstall = ({
  version,
  sourceType,
}: Pick<FlatApplication, 'version' | 'sourceType'>): boolean =>
  isDefined(version) || sourceType === ApplicationRegistrationSourceType.LOCAL;

export const compareDeclaredApplications = ({
  declaredApplications,
  flatApplicationMaps,
}: {
  declaredApplications: DeclaredInstalledApplication[];
  flatApplicationMaps: FlatApplicationCacheMaps;
}): DeclaredApplicationComparison[] =>
  declaredApplications.map((declaredApplication) => {
    const { universalIdentifier, version, shouldAutoUpgrade } =
      declaredApplication;
    const flatApplication = findActiveFlatApplicationByUniversalIdentifier(
      flatApplicationMaps,
      universalIdentifier,
    );

    return {
      ...declaredApplication,
      flatApplication,
      isOAuthClient:
        isDefined(flatApplication) && isOAuthOnlyApplication(flatApplication),
      hasExpectedVersion:
        isDefined(flatApplication) &&
        (isDefined(version)
          ? isDefined(flatApplication.version) &&
            isDefined(semver.valid(flatApplication.version)) &&
            semver.eq(flatApplication.version, version)
          : hasCompletedInstall(flatApplication)),
      hasExpectedAutoUpgrade:
        isDefined(flatApplication) &&
        (!isDefined(shouldAutoUpgrade) ||
          flatApplication.autoUpgrade === shouldAutoUpgrade),
    };
  });
