import { isDefined } from 'twenty-sdk/utils';

import { type TelegramPlanHistoryImportJobPayload } from 'src/logic-functions/types/telegram-plan-history-import-job-payload.type';
import { getTelegramHistoryImportState } from 'src/logic-functions/utils/get-telegram-history-import-state.util';
import { saveTelegramHistoryImportState } from 'src/logic-functions/utils/save-telegram-history-import-state.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

// kv has no compare-and-set: an older run finishing as this one started can overwrite its state
export const restoreOverwrittenTelegramHistoryImportRun = async ({
  connectedAccountId,
  runId,
  initialState,
}: Pick<
  TelegramPlanHistoryImportJobPayload,
  'connectedAccountId' | 'runId' | 'initialState'
>): Promise<TelegramHistoryImportState | null> => {
  if (!isDefined(initialState)) {
    return null;
  }

  const state = await getTelegramHistoryImportState(connectedAccountId);

  if (
    !isDefined(state) ||
    state.runId === runId ||
    state.status === 'IMPORTING' ||
    Date.parse(state.startedAt) >= Date.parse(initialState.startedAt)
  ) {
    return null;
  }

  console.log(
    `[telegram] history run ${runId}: restored after run ${state.runId} overwrote it while finishing`,
  );

  await saveTelegramHistoryImportState({
    connectedAccountId,
    state: initialState,
  });

  return initialState;
};
