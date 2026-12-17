import { defineLogicFunction } from 'twenty-sdk/define';

import { MESSENGER_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { refreshMessengerHistoryImportState } from 'src/logic-functions/utils/refresh-messenger-history-import-state.util';
import { scheduleMessengerHistoryImportRefresh } from 'src/logic-functions/utils/schedule-messenger-history-import-refresh.util';

export const messengerRefreshHistoryImportHandler = async ({
  connectedAccountId,
  runId,
  tick = 0,
}: {
  connectedAccountId: string;
  runId: string;
  tick?: number;
}): Promise<{ status: string }> => {
  const state = await refreshMessengerHistoryImportState(connectedAccountId);

  if (state?.runId !== runId || state.status !== 'IMPORTING') {
    return { status: state?.runId === runId ? state.status : 'REPLACED' };
  }

  await scheduleMessengerHistoryImportRefresh({
    connectedAccountId,
    runId,
    tick: tick + 1,
  });

  return { status: state.status };
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'messenger-refresh-history-import',
  description:
    'Moves a Messenger history import on while nobody has its settings open: queues lost conversations again and records the run as finished.',
  timeoutSeconds: 30,
  retryLimit: 3,
  handler: messengerRefreshHistoryImportHandler,
});
