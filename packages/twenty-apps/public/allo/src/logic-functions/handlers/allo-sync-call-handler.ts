import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type AlloSyncCallPayload } from 'src/logic-functions/types/allo-sync-call-payload.type';
import { buildRetryableAlloError } from 'src/logic-functions/utils/build-retryable-allo-error.util';
import {
  type AlloCallSyncResult,
  syncAlloCallOrThrow,
} from 'src/logic-functions/utils/sync-allo-call-or-throw.util';

export type AlloSyncCallResult = { success: true } & AlloCallSyncResult;

// Only Twenty's API fails here, and deterministic record ids make a rerun safe
export const alloSyncCallHandler = async ({
  payload,
  applicationId,
  coreApiClient,
}: {
  payload: Pick<AlloSyncCallPayload, 'call'>;
  applicationId: string | undefined;
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
}): Promise<AlloSyncCallResult> => {
  if (!isNonEmptyString(applicationId)) {
    throw new Error(
      'APPLICATION_ID is missing from the logic function runtime',
    );
  }

  const syncResult = await syncAlloCallOrThrow({
    coreApiClient,
    call: payload.call,
    applicationId,
  }).catch((error: unknown) => {
    throw buildRetryableAlloError({ operation: 'syncing the call', error });
  });

  return { success: true, ...syncResult };
};
