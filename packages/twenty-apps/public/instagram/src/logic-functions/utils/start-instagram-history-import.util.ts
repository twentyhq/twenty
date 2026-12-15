import { enqueueJobs } from 'twenty-sdk/logic-function';

import { INSTAGRAM_HISTORY_CONVERSATION_LIMIT } from 'src/constants/instagram-history-conversation-limit.constant';
import { INSTAGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getInstagramPlanHistoryImportJobId } from 'src/logic-functions/utils/get-instagram-history-import-job-id.util';
import { saveInstagramHistoryImportState } from 'src/logic-functions/utils/save-instagram-history-import-state.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';
import { type InstagramSettings } from 'src/types/instagram-settings.type';

export const startInstagramHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<InstagramSettings, 'importPolicy'>;
  delayMs?: number;
}): Promise<InstagramHistoryImportState> => {
  const state: InstagramHistoryImportState = {
    runId: crypto.randomUUID(),
    importPolicy: settings.importPolicy,
    conversationLimit: INSTAGRAM_HISTORY_CONVERSATION_LIMIT,
    status: 'IMPORTING',
    importedConversationCount: 0,
    processedConversationCount: 0,
    startedAt: new Date().toISOString(),
  };

  await saveInstagramHistoryImportState({ connectedAccountId, state });
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      INSTAGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getInstagramPlanHistoryImportJobId({ runId: state.runId }),
        payload: {
          connectedAccountId,
          runId: state.runId,
          initialState: state,
        },
      },
    ],
    delayMs,
  });

  console.log(
    `[instagram] history run ${state.runId}: started for connection ${connectedAccountId} (policy ${state.importPolicy}, planning in ${delayMs ?? 0}ms)`,
  );

  return state;
};
