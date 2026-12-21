import { isDefined } from 'twenty-sdk/utils';

import { type WhatsappPlanHistoryImportJobPayload } from 'src/logic-functions/types/whatsapp-plan-history-import-job-payload.type';
import { getWhatsappHistoryImportState } from 'src/logic-functions/utils/get-whatsapp-history-import-state.util';
import { saveWhatsappHistoryImportState } from 'src/logic-functions/utils/save-whatsapp-history-import-state.util';
import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

// kv has no compare-and-set: an older run finishing as this one started can overwrite its state
export const restoreOverwrittenWhatsappHistoryImportRun = async ({
  connectedAccountId,
  runId,
  initialState,
}: Pick<
  WhatsappPlanHistoryImportJobPayload,
  'connectedAccountId' | 'runId' | 'initialState'
>): Promise<WhatsappHistoryImportState | null> => {
  if (!isDefined(initialState)) {
    return null;
  }

  const state = await getWhatsappHistoryImportState(connectedAccountId);

  if (
    !isDefined(state) ||
    state.runId === runId ||
    state.status === 'IMPORTING' ||
    Date.parse(state.startedAt) >= Date.parse(initialState.startedAt)
  ) {
    return null;
  }

  console.log(
    `[whatsapp] history run ${runId}: restored after run ${state.runId} overwrote it while finishing`,
  );

  await saveWhatsappHistoryImportState({
    connectedAccountId,
    state: initialState,
  });

  return initialState;
};
