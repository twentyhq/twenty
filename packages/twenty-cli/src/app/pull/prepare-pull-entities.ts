import {
  type InstalledApplicationManifest,
  type Manifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { buildPullBaseEntities } from '@/app/pull/build-pull-base-entities';
import { buildPullEntities } from '@/app/pull/build-pull-entities';
import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';

export const preparePullEntities = ({
  manifest,
  installedApplications,
  baseManifest,
  baseInstalledApplications,
  scannedFiles,
  unreconciledUniversalIdentifiers,
  systemPermissionFlag,
}: {
  manifest: Manifest;
  installedApplications?: InstalledApplicationManifest[];
  baseManifest: Manifest | null;
  baseInstalledApplications?: InstalledApplicationManifest[];
  scannedFiles: ScannedSourceFile[];
  unreconciledUniversalIdentifiers?: ReadonlySet<string>;
  systemPermissionFlag?: Record<string, string>;
}) => {
  const sourceFileByUniversalIdentifier = new Map<string, ScannedSourceFile>();

  for (const file of scannedFiles) {
    if (file.isReadable && isDefined(file.universalIdentifier)) {
      sourceFileByUniversalIdentifier.set(
        file.universalIdentifier.toLowerCase(),
        file,
      );
    }
  }

  const { entities, skipped } = buildPullEntities({
    manifest,
    installedApplications,
    sourceFileByUniversalIdentifier,
    systemPermissionFlag,
  });
  const baseEntities = buildPullBaseEntities({
    entities: isDefined(baseManifest)
      ? buildPullEntities({
          manifest: baseManifest,
          // Without exported installed applications, the local files must not read as uninstalled applications
          installedApplications: isDefined(installedApplications)
            ? baseInstalledApplications
            : [],
          sourceFileByUniversalIdentifier,
        }).entities
      : [],
    unreconciledUniversalIdentifiers,
  });

  return { entities, baseEntities, skipped };
};
