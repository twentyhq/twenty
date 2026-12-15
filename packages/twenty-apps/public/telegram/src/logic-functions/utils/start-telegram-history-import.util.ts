import { enqueueJobs } from 'twenty-sdk/logic-function';

import { TELEGRAM_HISTORY_CONVERSATION_LIMIT } from 'src/constants/telegram-history-conversation-limit.constant';
import { TELEGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getTelegramPlanHistoryImportJobId } from 'src/logic-functions/utils/get-telegram-history-import-job-id.util';
import { saveTelegramHistoryImportState } from 'src/logic-functions/utils/save-telegram-history-import-state.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';
import { type TelegramSettings } from 'src/types/telegram-settings.type';

export const startTelegramHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<TelegramSettings, 'importPolicy'>;
  delayMs?: number;
}): Promise<TelegramHistoryImportState> => {
  const state: TelegramHistoryImportState = {
    runId: crypto.randomUUID(),
    importPolicy: settings.importPolicy,
    conversationLimit: TELEGRAM_HISTORY_CONVERSATION_LIMIT,
    status: 'IMPORTING',
    importedConversationCount: 0,
    processedConversationCount: 0,
    startedAt: new Date().toISOString(),
  };

  await saveTelegramHistoryImportState({ connectedAccountId, state });
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      TELEGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getTelegramPlanHistoryImportJobId({ runId: state.runId }),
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
    `[telegram] history run ${state.runId}: started for connection ${connectedAccountId} (policy ${state.importPolicy}, planning in ${delayMs ?? 0}ms)`,
  );

  return state;
};
