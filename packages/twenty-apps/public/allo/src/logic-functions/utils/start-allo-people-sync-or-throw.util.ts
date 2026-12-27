import { randomUUID } from 'node:crypto';

import { kv, RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { enqueueAlloSyncPeoplePageOrThrow } from 'src/logic-functions/utils/enqueue-allo-sync-people-page-or-throw.util';
import { getAlloPeopleSyncRunKey } from 'src/logic-functions/utils/get-allo-people-sync-run-key.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

// A new run id stops the pages that an earlier run still has queued
export const startAlloPeopleSyncOrThrow = async (
  connectedAccountId: string,
): Promise<void> => {
  const runId = randomUUID();

  try {
    await kv.set(getAlloPeopleSyncRunKey(connectedAccountId), runId);
    await enqueueAlloSyncPeoplePageOrThrow({
      connectedAccountId,
      runId,
      page: 1,
    });
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Starting the push of people to Allo failed: ${toErrorMessage(error)}`,
    );
  }
};
