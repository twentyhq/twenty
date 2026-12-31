import { type Manifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { buildPullBaseEntities } from '@/app/pull/build-pull-base-entities';
import {
  buildPullEntities,
  type PullEntity,
  type SkippedPullEntity,
} from '@/app/pull/build-pull-entities';
import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';

const findUnpulledWorkspaceApplicationChanges = ({
  entities,
  baseEntities,
  scannedFiles,
}: {
  entities: PullEntity[];
  baseEntities: PullEntity[];
  scannedFiles: ScannedSourceFile[];
}): SkippedPullEntity[] => {
  const file = scannedFiles.find(
    ({ targetFunctionName }) =>
      targetFunctionName === 'defineWorkspaceApplication',
  );
  const application = entities.find(({ kind }) => kind === 'application');
  const baseApplication = baseEntities.find(
    ({ kind }) => kind === 'application',
  );

  if (
    !isDefined(file) ||
    !isDefined(application) ||
    !isDefined(baseApplication) ||
    JSON.stringify(application.config) ===
      JSON.stringify(baseApplication.config)
  ) {
    return [];
  }

  return [
    {
      kind: 'application',
      universalIdentifier: application.universalIdentifier,
      reason: `the application settings changed in the workspace, and pull does not rewrite defineWorkspaceApplication. Update ${file.relativePath} by hand`,
    },
  ];
};

export const preparePullEntities = ({
  manifest,
  baseManifest,
  scannedFiles,
  unreconciledUniversalIdentifiers,
  systemPermissionFlag,
}: {
  manifest: Manifest;
  baseManifest: Manifest | null;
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
    sourceFileByUniversalIdentifier,
    systemPermissionFlag,
  });
  const baseEntities = buildPullBaseEntities({
    entities: isDefined(baseManifest)
      ? buildPullEntities({
          manifest: baseManifest,
          sourceFileByUniversalIdentifier,
        }).entities
      : [],
    unreconciledUniversalIdentifiers,
  });

  return {
    entities,
    baseEntities,
    skipped: [
      ...skipped,
      ...findUnpulledWorkspaceApplicationChanges({
        entities,
        baseEntities,
        scannedFiles,
      }),
    ],
  };
};
