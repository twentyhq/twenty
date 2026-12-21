import { isDefined } from 'twenty-sdk/utils';

import { type LinkedinPlanHistoryImportJobPayload } from 'src/logic-functions/types/linkedin-plan-history-import-job-payload.type';
import { getLinkedinHistoryImportState } from 'src/logic-functions/utils/get-linkedin-history-import-state.util';
import { saveLinkedinHistoryImportState } from 'src/logic-functions/utils/save-linkedin-history-import-state.util';
import { type LinkedinHistoryImportState } from 'src/types/linkedin-history-import-state.type';

// kv has no compare-and-set: an older run finishing as this one started can overwrite its state
export const restoreOverwrittenLinkedinHistoryImportRun = async ({
  connectedAccountId,
  runId,
  initialState,
}: Pick<
  LinkedinPlanHistoryImportJobPayload,
  'connectedAccountId' | 'runId' | 'initialState'
>): Promise<LinkedinHistoryImportState | null> => {
  if (!isDefined(initialState)) {
    return null;
  }

  const state = await getLinkedinHistoryImportState(connectedAccountId);

  if (
    !isDefined(state) ||
    state.runId === runId ||
    state.status === 'IMPORTING' ||
    Date.parse(state.startedAt) >= Date.parse(initialState.startedAt)
  ) {
    return null;
  }

  console.log(
    `[linkedin] history run ${runId}: restored after run ${state.runId} overwrote it while finishing`,
  );

  await saveLinkedinHistoryImportState({
    connectedAccountId,
    state: initialState,
  });

  return initialState;
};
