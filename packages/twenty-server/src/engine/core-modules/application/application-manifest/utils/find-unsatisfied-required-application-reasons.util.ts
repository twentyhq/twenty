import semver from 'semver';
import { type RequiredApplicationManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';

export const findUnsatisfiedRequiredApplicationReasons = ({
  requiredApplications,
  flatApplicationMaps,
}: {
  requiredApplications: RequiredApplicationManifest[];
  flatApplicationMaps: FlatApplicationCacheMaps;
}): string[] =>
  requiredApplications.flatMap(({ universalIdentifier, versionRange }) => {
    const installedFlatApplication =
      findActiveFlatApplicationByUniversalIdentifier(
        flatApplicationMaps,
        universalIdentifier,
      );

    if (!isDefined(installedFlatApplication)) {
      return [
        `application ${universalIdentifier} (${versionRange}) is not installed`,
      ];
    }

    const { name, version } = installedFlatApplication;
    const isSatisfied =
      isDefined(version) && isDefined(semver.valid(version))
        ? semver.satisfies(version, versionRange, { includePrerelease: true })
        : semver.validRange(versionRange) === '*';

    return isSatisfied
      ? []
      : [
          `application "${name}" (${universalIdentifier}) is installed at version ${version ?? 'unknown'}, which does not satisfy ${versionRange}`,
        ];
  });
