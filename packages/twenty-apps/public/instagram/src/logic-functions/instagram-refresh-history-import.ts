import { defineLogicFunction } from 'twenty-sdk/define';

import { INSTAGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { refreshInstagramHistoryImportState } from 'src/logic-functions/utils/refresh-instagram-history-import-state.util';
import { scheduleInstagramHistoryImportRefresh } from 'src/logic-functions/utils/schedule-instagram-history-import-refresh.util';

export const instagramRefreshHistoryImportHandler = async ({
  connectedAccountId,
  runId,
  tick = 0,
}: {
  connectedAccountId: string;
  runId: string;
  tick?: number;
}): Promise<{ status: string }> => {
  const state = await refreshInstagramHistoryImportState(connectedAccountId);

  if (state?.runId !== runId || state.status !== 'IMPORTING') {
    return { status: state?.runId === runId ? state.status : 'REPLACED' };
  }

  await scheduleInstagramHistoryImportRefresh({
    connectedAccountId,
    runId,
    tick: tick + 1,
  });

  return { status: state.status };
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-refresh-history-import',
  description:
    'Moves an Instagram history import on while nobody has its settings open: queues lost conversations again and records the run as finished.',
  timeoutSeconds: 30,
  retryLimit: 3,
  handler: instagramRefreshHistoryImportHandler,
});
