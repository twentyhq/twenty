import { isArray } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { INSTALLED_APPLICATION_CHANGE_SELECTION } from '@/app/deployment/constants/installed-application-change-selection.constant';
import { isFieldUnsupportedByServer } from '@/app/deployment/is-field-unsupported-by-server';
import { isInstalledApplicationChange } from '@/app/deployment/is-installed-application-change';
import { toDeclaredInstalledApplications } from '@/app/deployment/to-declared-installed-applications';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';
import { type Output } from '@/output/types/output.type';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

export const fetchInstalledApplicationChanges = async ({
  build,
  inferDeletionFromMissingEntities,
  target,
  signal,
  output,
}: {
  build: ToolingBuild;
  inferDeletionFromMissingEntities: boolean | undefined;
  target: ResolvedTarget;
  signal: AbortSignal;
  output: Pick<Output, 'warn'>;
}): Promise<InstalledApplicationChange[]> => {
  const { installedApplications } = build;

  if (!isDefined(installedApplications)) {
    return [];
  }

  const hasDeclaredApplications = isNonEmptyArray(installedApplications);

  if (!hasDeclaredApplications && inferDeletionFromMissingEntities !== true) {
    return [];
  }

  try {
    const data = await createMetadataClient({ target, signal }).query({
      __name: 'FindInstalledApplicationChanges',
      findInstalledApplicationChanges: {
        __args: {
          universalIdentifier: build.application.universalIdentifier,
          installedApplications: toDeclaredInstalledApplications(
            installedApplications,
          ),
          manifest: build.manifest,
          ...(isDefined(inferDeletionFromMissingEntities) && {
            inferDeletionFromMissingEntities,
          }),
        },
        ...INSTALLED_APPLICATION_CHANGE_SELECTION,
      },
    });
    const changes: unknown = data?.findInstalledApplicationChanges;

    if (!isArray(changes) || !changes.every(isInstalledApplicationChange)) {
      throw new CliError({
        code: 'INVALID_RESPONSE',
        message: 'The server returned an invalid list of application changes.',
      });
    }

    return changes;
  } catch (error) {
    if (
      !isFieldUnsupportedByServer({
        error,
        fieldName: 'findInstalledApplicationChanges',
        typeName: 'Query',
      })
    ) {
      throw error;
    }

    if (hasDeclaredApplications) {
      output.warn({
        code: 'INSTALLED_APPLICATIONS_UNSUPPORTED',
        message:
          'This server cannot install the applications declared with defineInstalledApplication. Upgrade it, or install them with twenty app install.',
      });
    }

    return [];
  }
};
