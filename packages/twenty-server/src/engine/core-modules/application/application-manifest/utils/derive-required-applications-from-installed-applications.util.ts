import semver from 'semver';
import {
  type RequiredApplicationManifest,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { compareByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/compare-by-universal-identifier.util';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

export const deriveRequiredApplicationsFromInstalledApplications = ({
  flatApplicationMaps,
  workspaceCustomFlatApplication,
}: {
  flatApplicationMaps: FlatApplicationCacheMaps;
  workspaceCustomFlatApplication: Pick<FlatApplication, 'id'>;
}): RequiredApplicationManifest[] =>
  Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .filter(
      ({ id, deletedAt, universalIdentifier }) =>
        !isDefined(deletedAt) &&
        id !== workspaceCustomFlatApplication.id &&
        universalIdentifier !==
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    )
    .map(({ universalIdentifier, version }) => ({
      universalIdentifier,
      versionRange: isDefined(semver.valid(version)) ? `^${version}` : '*',
    }))
    .sort(compareByUniversalIdentifier);
