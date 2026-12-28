import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isFieldUnsupportedByServer } from '@/app/deployment/is-field-unsupported-by-server';
import { toDeclaredInstalledApplications } from '@/app/deployment/to-declared-installed-applications';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

// Returns undefined on a server that predates the apply job
export const triggerApplyJob = async ({
  build,
  inferDeletionFromMissingEntities,
  approvedDeletionUniversalIdentifiers,
  target,
  signal,
}: {
  build: ToolingBuild;
  inferDeletionFromMissingEntities: boolean | undefined;
  approvedDeletionUniversalIdentifiers: string[];
  target: ResolvedTarget;
  signal: AbortSignal;
}): Promise<string | undefined> => {
  const { manifest, installedApplications } = build;

  try {
    const data = await createMetadataClient({ target, signal }).mutation({
      __name: 'TriggerApplyApplication',
      triggerApplyApplication: {
        __args: {
          manifest,
          approvedDeletionUniversalIdentifiers,
          ...(isDefined(installedApplications) && {
            installedApplications: toDeclaredInstalledApplications(
              installedApplications,
            ),
          }),
          ...(isDefined(inferDeletionFromMissingEntities) && {
            inferDeletionFromMissingEntities,
          }),
        },
        jobId: true,
      },
    });
    const job = data?.triggerApplyApplication;

    if (!isPlainObject(job) || !isNonEmptyString(job.jobId)) {
      throw new CliError({
        code: 'INVALID_RESPONSE',
        message: 'The server did not return an apply job identifier.',
      });
    }

    return job.jobId;
  } catch (error) {
    if (
      isFieldUnsupportedByServer({
        error,
        fieldName: 'triggerApplyApplication',
        typeName: 'Mutation',
      })
    ) {
      return undefined;
    }

    throw error;
  }
};
