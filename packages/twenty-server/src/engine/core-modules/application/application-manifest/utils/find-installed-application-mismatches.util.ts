import semver from 'semver';
import { type InstalledApplicationManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

export const findInstalledApplicationMismatches = ({
  installedApplications,
  flatApplicationMaps,
}: {
  installedApplications: Pick<
    InstalledApplicationManifest,
    'universalIdentifier' | 'version'
  >[];
  flatApplicationMaps: FlatApplicationCacheMaps;
}): string[] =>
  installedApplications.flatMap(({ universalIdentifier, version }) => {
    const flatApplication = findActiveFlatApplicationByUniversalIdentifier(
      flatApplicationMaps,
      universalIdentifier,
    );

    if (!isDefined(flatApplication)) {
      return [`application ${universalIdentifier} is not installed`];
    }

    if (isOAuthOnlyApplication(flatApplication)) {
      return [
        `application "${flatApplication.name}" (${universalIdentifier}) is an OAuth client and cannot be declared as installed`,
      ];
    }

    const isExpectedVersion =
      !isDefined(version) ||
      (isDefined(flatApplication.version) &&
        isDefined(semver.valid(flatApplication.version)) &&
        semver.eq(flatApplication.version, version));

    return isExpectedVersion
      ? []
      : [
          `application "${flatApplication.name}" (${universalIdentifier}) is installed at version ${flatApplication.version ?? 'unknown'} instead of ${version}`,
        ];
  });
