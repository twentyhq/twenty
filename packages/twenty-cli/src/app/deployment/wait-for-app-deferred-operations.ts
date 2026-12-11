import { isNumber } from '@sniptt/guards';
import { setTimeout as delay } from 'node:timers/promises';

import { APP_APPLY } from '@/app/deployment/constants/app-apply.constant';
import { isFieldUnsupportedByServer } from '@/app/deployment/is-field-unsupported-by-server';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

export const waitForAppDeferredOperations = async ({
  universalIdentifier,
  target,
  signal,
}: {
  universalIdentifier: string;
  target: ResolvedTarget;
  signal: AbortSignal;
}) => {
  const client = createMetadataClient({ target, signal });
  const deadline =
    Date.now() + APP_APPLY.DEFERRED_OPERATIONS_TIMEOUT_MILLISECONDS;

  while (Date.now() < deadline) {
    const data = await client
      .query({
        __name: 'FindApplicationPendingDeferredOperationCount',
        findApplicationPendingDeferredOperationCount: {
          __args: { universalIdentifier },
        },
      })
      .catch((error: unknown) => {
        if (
          isFieldUnsupportedByServer({
            error,
            fieldName: 'findApplicationPendingDeferredOperationCount',
            typeName: 'Query',
          })
        ) {
          return { findApplicationPendingDeferredOperationCount: 0 };
        }

        throw error;
      });
    const pendingCount = data?.findApplicationPendingDeferredOperationCount;

    if (!isNumber(pendingCount)) {
      throw new CliError({
        code: 'INVALID_RESPONSE',
        message:
          'The server did not return the pending deferred operations of the app.',
      });
    }

    if (pendingCount === 0) {
      return;
    }

    await delay(
      APP_APPLY.DEFERRED_OPERATIONS_POLL_INTERVAL_MILLISECONDS,
      undefined,
      {
        signal,
      },
    );
  }

  throw new CliError({
    code: 'TIMEOUT',
    message: `The deferred operations of ${universalIdentifier} were still running after two minutes.`,
    hint: 'The app is applied. Its deferred operations are still running in the background.',
  });
};
