import { enqueueJobs } from 'twenty-sdk/logic-function';

import { MESSENGER_HISTORY_CONVERSATION_LIMIT } from 'src/constants/messenger-history-import.constant';
import { MESSENGER_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getMessengerPlanHistoryImportJobId } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';
import { saveMessengerHistoryImportState } from 'src/logic-functions/utils/save-messenger-history-import-state.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { type MessengerSettings } from 'src/types/messenger-settings.type';

export const startMessengerHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<MessengerSettings, 'importPolicy'>;
  delayMs?: number;
}): Promise<MessengerHistoryImportState> => {
  const state: MessengerHistoryImportState = {
    runId: crypto.randomUUID(),
    importPolicy: settings.importPolicy,
    conversationLimit: MESSENGER_HISTORY_CONVERSATION_LIMIT,
    status: 'IMPORTING',
    importedConversationCount: 0,
    processedConversationCount: 0,
    startedAt: new Date().toISOString(),
  };

  await saveMessengerHistoryImportState({ connectedAccountId, state });
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      MESSENGER_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getMessengerPlanHistoryImportJobId({ runId: state.runId }),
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
    `[messenger] history run ${state.runId}: started for connection ${connectedAccountId} (policy ${state.importPolicy}, planning in ${delayMs ?? 0}ms)`,
  );

  return state;
};
