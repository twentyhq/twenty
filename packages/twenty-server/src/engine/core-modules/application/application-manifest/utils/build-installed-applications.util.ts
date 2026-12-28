import semver from 'semver';
import {
  INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
  type InstalledApplicationManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { compareByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/compare-by-universal-identifier.util';
import { findInstalledFlatApplications } from 'src/engine/core-modules/application/application-manifest/utils/find-installed-flat-applications.util';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

export const buildInstalledApplications = ({
  flatApplicationMaps,
  workspaceCustomFlatApplication,
}: {
  flatApplicationMaps: FlatApplicationCacheMaps;
  workspaceCustomFlatApplication: Pick<FlatApplication, 'id'>;
}): InstalledApplicationManifest[] =>
  findInstalledFlatApplications({
    flatApplicationMaps,
    workspaceCustomFlatApplication,
  })
    .map(({ universalIdentifier, name, version, autoUpgrade }) => {
      const declaredVersion = autoUpgrade
        ? INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION
        : semver.valid(version);

      return {
        universalIdentifier,
        name,
        ...(isDefined(declaredVersion) ? { version: declaredVersion } : {}),
      };
    })
    .sort(compareByUniversalIdentifier);
