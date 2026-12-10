import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallUpsertOutcome } from 'src/logic-functions/types/call-upsert-outcome.type';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';
import { computeAlloCallId } from 'src/logic-functions/utils/compute-allo-call-id.util';
import { upsertCallOrThrow } from 'src/logic-functions/utils/upsert-call-or-throw.util';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome;
};

export const syncAlloCallOrThrow = async ({
  coreApiClient,
  call,
  applicationId,
}: {
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
  call: AlloCallCompletedEvent;
  applicationId: string;
}): Promise<AlloCallSyncResult> => {
  const callId = computeAlloCallId(call.id);

  const outcome = await upsertCallOrThrow({
    coreApiClient,
    callId,
    fields: buildAlloCallSyncFields({ call, applicationId }),
  });

  return { outcome };
};
