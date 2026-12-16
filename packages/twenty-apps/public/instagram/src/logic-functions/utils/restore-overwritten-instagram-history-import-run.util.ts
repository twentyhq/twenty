import { isDefined } from 'twenty-sdk/utils';

import { type InstagramPlanHistoryImportJobPayload } from 'src/logic-functions/types/instagram-plan-history-import-job-payload.type';
import { getInstagramHistoryImportState } from 'src/logic-functions/utils/get-instagram-history-import-state.util';
import { saveInstagramHistoryImportState } from 'src/logic-functions/utils/save-instagram-history-import-state.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

// kv has no compare-and-set: an older run finishing as this one started can overwrite its state
export const restoreOverwrittenInstagramHistoryImportRun = async ({
  connectedAccountId,
  runId,
  initialState,
}: Pick<
  InstagramPlanHistoryImportJobPayload,
  'connectedAccountId' | 'runId' | 'initialState'
>): Promise<InstagramHistoryImportState | null> => {
  if (!isDefined(initialState)) {
    return null;
  }

  const state = await getInstagramHistoryImportState(connectedAccountId);

  if (
    !isDefined(state) ||
    state.runId === runId ||
    state.status === 'IMPORTING' ||
    Date.parse(state.startedAt) >= Date.parse(initialState.startedAt)
  ) {
    return null;
  }

  console.log(
    `[instagram] history run ${runId}: restored after run ${state.runId} overwrote it while finishing`,
  );

  await saveInstagramHistoryImportState({
    connectedAccountId,
    state: initialState,
  });

  return initialState;
};
