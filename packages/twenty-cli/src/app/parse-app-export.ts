import { isArray, isNull, isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isInstalledApplications } from '@/app/is-installed-applications';
import { isSameUniversalIdentifier } from '@/app/is-same-universal-identifier';
import { parsePullFiles } from '@/app/pull/parse-pull-files';
import { isExportedManifest } from '@/app/pull/is-exported-manifest';
import { toPullManifest } from '@/app/pull/to-pull-manifest';
import {
  type AppExport,
  type AppExportCoverageEntry,
} from '@/app/types/app-export.type';
import { CliError } from '@/output/cli-error';

const isCoverageEntry = (value: unknown): value is AppExportCoverageEntry =>
  isPlainObject(value) &&
  isString(value.metadataName) &&
  isString(value.universalIdentifier) &&
  isString(value.status) &&
  (isString(value.reason) || isNull(value.reason));

export const parseAppExport = ({
  value,
  universalIdentifier,
}: {
  value: unknown;
  universalIdentifier: string;
}): AppExport => {
  const applicationExport = value;

  if (
    !isPlainObject(applicationExport) ||
    !isPlainObject(applicationExport.application) ||
    !isString(applicationExport.application.universalIdentifier) ||
    !isSameUniversalIdentifier({
      value: applicationExport.application.universalIdentifier,
      universalIdentifier,
    }) ||
    !isString(applicationExport.application.displayName) ||
    !isString(applicationExport.application.sourceType) ||
    !isExportedManifest(applicationExport.manifest) ||
    !isSameUniversalIdentifier({
      value: applicationExport.manifest.application.universalIdentifier,
      universalIdentifier,
    }) ||
    (isDefined(applicationExport.installedApplications) &&
      !isInstalledApplications(applicationExport.installedApplications)) ||
    !isArray(applicationExport.coverage) ||
    !applicationExport.coverage.every(isCoverageEntry) ||
    !isArray(applicationExport.files)
  ) {
    throw new CliError({
      code: 'INVALID_RESPONSE',
      message: `The server returned an export of ${universalIdentifier} that this CLI cannot read.`,
    });
  }

  const manifest = toPullManifest(applicationExport.manifest);

  return {
    application: {
      universalIdentifier: applicationExport.application.universalIdentifier,
      displayName: applicationExport.application.displayName,
      sourceType: applicationExport.application.sourceType,
    },
    manifest: applicationExport.manifest,
    ...(isDefined(applicationExport.installedApplications)
      ? {
          installedApplications: applicationExport.installedApplications.map(
            ({ universalIdentifier, name, version }) => ({
              universalIdentifier,
              ...(isDefined(name) ? { name } : {}),
              ...(isDefined(version) ? { version } : {}),
            }),
          ),
        }
      : {}),
    coverage: applicationExport.coverage,
    files: parsePullFiles({
      value: applicationExport.files,
      logicFunctions: manifest.logicFunctions ?? [],
      frontComponents: manifest.frontComponents ?? [],
    }),
  };
};
