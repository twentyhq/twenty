import { defineLogicFunction } from 'twenty-sdk/define';

import { LINKEDIN_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { refreshLinkedinHistoryImportState } from 'src/logic-functions/utils/refresh-linkedin-history-import-state.util';
import { scheduleLinkedinHistoryImportRefresh } from 'src/logic-functions/utils/schedule-linkedin-history-import-refresh.util';

export const linkedinRefreshHistoryImportHandler = async ({
  connectedAccountId,
  runId,
  tick = 0,
}: {
  connectedAccountId: string;
  runId: string;
  tick?: number;
}): Promise<{ status: string }> => {
  const state = await refreshLinkedinHistoryImportState(connectedAccountId);

  if (state?.runId !== runId || state.status !== 'IMPORTING') {
    return { status: state?.runId === runId ? state.status : 'REPLACED' };
  }

  await scheduleLinkedinHistoryImportRefresh({
    connectedAccountId,
    runId,
    tick: tick + 1,
  });

  return { status: state.status };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-refresh-history-import',
  description:
    'Moves a LinkedIn history import on while nobody has its settings open: queues lost conversations again and records the run as finished.',
  timeoutSeconds: 30,
  retryLimit: 3,
  handler: linkedinRefreshHistoryImportHandler,
});
