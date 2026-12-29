import semver from 'semver';
import {
  type InstalledApplicationManifest,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { compareByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/compare-by-universal-identifier.util';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

export const buildInstalledApplicationsManifest = ({
  flatApplicationMaps,
  workspaceCustomFlatApplication,
}: {
  flatApplicationMaps: FlatApplicationCacheMaps;
  workspaceCustomFlatApplication: Pick<FlatApplication, 'id'>;
}): InstalledApplicationManifest[] =>
  Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .filter(
      (flatApplication) =>
        !isDefined(flatApplication.deletedAt) &&
        !isOAuthOnlyApplication(flatApplication) &&
        flatApplication.id !== workspaceCustomFlatApplication.id &&
        flatApplication.universalIdentifier !==
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    )
    .map(({ universalIdentifier, name, version }) => ({
      universalIdentifier,
      name,
      ...(isDefined(version) && isDefined(semver.valid(version))
        ? { version }
        : {}),
    }))
    .sort(compareByUniversalIdentifier);
