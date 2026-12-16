import { enqueueJobs } from 'twenty-sdk/logic-function';

import { LINKEDIN_HISTORY_CONVERSATION_LIMIT } from 'src/constants/linkedin-history-conversation-limit.constant';
import { LINKEDIN_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getLinkedinPlanHistoryImportJobId } from 'src/logic-functions/utils/get-linkedin-history-import-job-id.util';
import { saveLinkedinHistoryImportState } from 'src/logic-functions/utils/save-linkedin-history-import-state.util';
import { type LinkedinHistoryImportState } from 'src/types/linkedin-history-import-state.type';
import { type LinkedinSettings } from 'src/types/linkedin-settings.type';

export const startLinkedinHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<LinkedinSettings, 'importPolicy'>;
  delayMs?: number;
}): Promise<LinkedinHistoryImportState> => {
  const state: LinkedinHistoryImportState = {
    runId: crypto.randomUUID(),
    importPolicy: settings.importPolicy,
    conversationLimit: LINKEDIN_HISTORY_CONVERSATION_LIMIT,
    status: 'IMPORTING',
    importedConversationCount: 0,
    processedConversationCount: 0,
    startedAt: new Date().toISOString(),
  };

  await saveLinkedinHistoryImportState({ connectedAccountId, state });
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      LINKEDIN_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getLinkedinPlanHistoryImportJobId({ runId: state.runId }),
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
    `[linkedin] history run ${state.runId}: started for connection ${connectedAccountId} (policy ${state.importPolicy}, planning in ${delayMs ?? 0}ms)`,
  );

  return state;
};
