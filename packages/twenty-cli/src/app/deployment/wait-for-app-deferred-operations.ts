import { isArray, isNumber, isString } from '@sniptt/guards';
import { setTimeout as delay } from 'node:timers/promises';
import { isPlainObject } from 'twenty-shared/utils';

import { APP_APPLY } from '@/app/deployment/constants/app-apply.constant';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

const isQueryUnsupportedByServer = (error: unknown) => {
  if (!(error instanceof CliError) || error.code !== 'GRAPHQL_ERROR') {
    return false;
  }

  const errors = error.details?.errors;

  return (
    isArray(errors) &&
    errors.some(
      (entry: unknown) =>
        isPlainObject(entry) &&
        isString(entry.message) &&
        entry.message.startsWith(
          'Cannot query field "findApplicationPendingDeferredOperationCount" on type "Query".',
        ),
    )
  );
};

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
        if (isQueryUnsupportedByServer(error)) {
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
