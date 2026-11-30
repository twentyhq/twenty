import { setTimeout as delay } from 'node:timers/promises';

import { createAppNotInstalledError } from '@/app/create-app-not-installed-error';
import { APP_UNINSTALL } from '@/app/deployment/constants/app-uninstall.constant';
import { isApplicationNotFoundError } from '@/app/is-application-not-found-error';
import { isDeferredWorkspaceOperationsInProgressError } from '@/app/is-deferred-workspace-operations-in-progress-error';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

const requestUninstallOnceDeferredOperationsAreDone = async ({
  client,
  universalIdentifier,
  signal,
}: {
  client: ReturnType<typeof createMetadataClient>;
  universalIdentifier: string;
  signal: AbortSignal;
}) => {
  const deadline =
    Date.now() + APP_UNINSTALL.DEFERRED_OPERATIONS_TIMEOUT_MILLISECONDS;

  while (true) {
    try {
      return await client.mutation({
        __name: 'UninstallApplication',
        uninstallApplication: { __args: { universalIdentifier } },
      });
    } catch (error) {
      if (
        !isDeferredWorkspaceOperationsInProgressError(error) ||
        Date.now() >= deadline
      ) {
        throw error;
      }

      await delay(
        APP_UNINSTALL.DEFERRED_OPERATIONS_POLL_INTERVAL_MILLISECONDS,
        undefined,
        { signal },
      );
    }
  }
};

export const uninstallApp = async ({
  universalIdentifier,
  target,
  signal,
}: {
  universalIdentifier: string;
  target: ResolvedTarget;
  signal: AbortSignal;
}) => {
  const data = await requestUninstallOnceDeferredOperationsAreDone({
    client: createMetadataClient({ target, signal }),
    universalIdentifier,
    signal,
  }).catch((error: unknown) => {
    if (isApplicationNotFoundError({ error, field: 'uninstallApplication' })) {
      throw createAppNotInstalledError({
        universalIdentifier,
        apiUrl: target.apiUrl,
      });
    }

    throw error;
  });

  if (data?.uninstallApplication !== true) {
    throw new CliError({
      code: 'INVALID_RESPONSE',
      message: `The server did not confirm the uninstall of ${universalIdentifier}.`,
    });
  }
};
