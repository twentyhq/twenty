import { isDefined } from 'twenty-sdk/utils';

import { type MessengerPlanHistoryImportJobPayload } from 'src/logic-functions/types/messenger-plan-history-import-job-payload.type';
import { getMessengerHistoryImportState } from 'src/logic-functions/utils/get-messenger-history-import-state.util';
import { saveMessengerHistoryImportState } from 'src/logic-functions/utils/save-messenger-history-import-state.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

// kv has no compare-and-set: an older run finishing as this one started can overwrite its state
export const restoreOverwrittenMessengerHistoryImportRun = async ({
  connectedAccountId,
  runId,
  initialState,
}: Pick<
  MessengerPlanHistoryImportJobPayload,
  'connectedAccountId' | 'runId' | 'initialState'
>): Promise<MessengerHistoryImportState | null> => {
  if (!isDefined(initialState)) {
    return null;
  }

  const state = await getMessengerHistoryImportState(connectedAccountId);

  if (
    !isDefined(state) ||
    state.runId === runId ||
    state.status === 'IMPORTING' ||
    Date.parse(state.startedAt) >= Date.parse(initialState.startedAt)
  ) {
    return null;
  }

  console.log(
    `[messenger] history run ${runId}: restored after run ${state.runId} overwrote it while finishing`,
  );

  await saveMessengerHistoryImportState({
    connectedAccountId,
    state: initialState,
  });

  return initialState;
};
