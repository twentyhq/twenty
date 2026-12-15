import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  getConnection,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/telegram-attachment-deadline-margin-milliseconds.constant';
import { TELEGRAM_CHAT_OPTIONS_MAX_COUNT } from 'src/constants/telegram-chat-options-max-count.constant';
import { TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS } from 'src/constants/telegram-import-history-timeout-seconds.constant';
import { TELEGRAM_INITIAL_SYNC_POLL_DELAY_MILLISECONDS } from 'src/constants/telegram-initial-sync-poll-delay-milliseconds.constant';
import { TELEGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramPlanHistoryImportJobPayload } from 'src/logic-functions/types/telegram-plan-history-import-job-payload.type';
import { failTelegramHistoryImportJob } from 'src/logic-functions/utils/fail-telegram-history-import-job.util';
import { scheduleTelegramHistoryImportRefresh } from 'src/logic-functions/utils/schedule-telegram-history-import-refresh.util';
import { restoreOverwrittenTelegramHistoryImportRun } from 'src/logic-functions/utils/restore-overwritten-telegram-history-import-run.util';
import { getActiveTelegramHistoryImportState } from 'src/logic-functions/utils/get-active-telegram-history-import-state.util';
import { getTelegramPlanHistoryImportJobId } from 'src/logic-functions/utils/get-telegram-history-import-job-id.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { isTelegramInitialSyncInProgress } from 'src/logic-functions/utils/is-telegram-initial-sync-in-progress.util';
import {
  getTelegramHistoryImportPlanning,
  saveTelegramHistoryImportChatProgress,
  saveTelegramHistoryImportPlanning,
} from 'src/logic-functions/utils/telegram-history-import-kv.util';
import { scheduleNextTelegramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-telegram-history-import-contacts.util';
import { orderSelectedTelegramChatsByRecency } from 'src/logic-functions/utils/order-selected-telegram-chats-by-recency.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';
import {
  requestUnipile,
  UnipileRateLimitError,
} from 'src/unipile/utils/request-unipile.util';

type TelegramPlanHistoryImportResult = {
  status: 'CANCELLED' | 'PAUSED' | 'PLANNED';
  conversationCount?: number;
};

const pausePlanning = async ({
  payload,
  delayMs,
  isRateLimited,
}: {
  payload: TelegramPlanHistoryImportJobPayload;
  delayMs: number;
  isRateLimited: boolean;
}): Promise<TelegramPlanHistoryImportResult> => {
  const nextPayload = {
    ...payload,
    continuationIndex: (payload.continuationIndex ?? 0) + 1,
  };
  const planJobId = getTelegramPlanHistoryImportJobId(nextPayload);

  // Queued first: a planning naming a job that does not exist yet reads as a stalled run
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      TELEGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [{ jobId: planJobId, payload: nextPayload }],
    delayMs,
  });
  await saveTelegramHistoryImportPlanning({
    ...payload,
    planning: {
      planJobId,
      // The settings page presents a resume date as a Telegram rate limit
      resumeAt: isRateLimited
        ? new Date(Date.now() + delayMs).toISOString()
        : undefined,
    },
  });

  return { status: 'PAUSED' };
};

const listChatsToImport = async ({
  connectedAccountId,
  unipileAccountId,
  state,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  state: Pick<TelegramHistoryImportState, 'importPolicy' | 'conversationLimit'>;
  deadlineAtMs: number;
}): Promise<UnipileChat[]> => {
  if (state.importPolicy !== 'SELECTED') {
    return listMostRecentUnipileChats({
      accountId: unipileAccountId,
      limit: state.conversationLimit,
      deadlineAtMs,
    });
  }

  const { selectedChats } = await getTelegramSettings(connectedAccountId);
  const recentChats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    limit: TELEGRAM_CHAT_OPTIONS_MAX_COUNT,
    deadlineAtMs,
  });
  const recentChatIds = new Set(recentChats.map(({ id }) => id));

  console.log(
    `[telegram] ${selectedChats.filter(({ id }) => recentChatIds.has(id)).length} of ${selectedChats.length} selected conversations are among the ${recentChats.length} most recent ones`,
  );

  return orderSelectedTelegramChatsByRecency({ selectedChats, recentChats });
};

const planHistoryImport = async ({
  payload,
  state,
  invokedAt,
}: {
  payload: TelegramPlanHistoryImportJobPayload;
  state: TelegramHistoryImportState;
  invokedAt: number;
}): Promise<TelegramPlanHistoryImportResult> => {
  const { connectedAccountId, runId } = payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Telegram connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    invokedAt +
    TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
    TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  let chats: UnipileChat[];

  try {
    const account = await requestUnipile(
      'get account',
      () => getUnipileAccount(unipileAccountId),
      { deadlineAtMs },
    );

    console.log(
      `[telegram] history run ${runId}: initial sync ${account.initial_sync?.status ?? 'unknown'} (started ${account.initial_sync?.started_at ?? '-'}, account created ${account.created_at})`,
    );

    if (isTelegramInitialSyncInProgress(account)) {
      console.log(
        `[telegram] history run ${runId}: waiting for the initial sync (${account.initial_sync?.status})`,
      );

      return pausePlanning({
        payload,
        delayMs: TELEGRAM_INITIAL_SYNC_POLL_DELAY_MILLISECONDS,
        isRateLimited: false,
      });
    }

    chats = await listChatsToImport({
      connectedAccountId,
      unipileAccountId,
      state,
      deadlineAtMs,
    });
  } catch (error) {
    if (!(error instanceof UnipileRateLimitError)) {
      throw error;
    }

    console.log(
      `[telegram] history run ${runId}: listing paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    return pausePlanning({
      payload,
      delayMs: error.retryAfterSeconds * 1000,
      isRateLimited: true,
    });
  }

  if (!isDefined(await getActiveTelegramHistoryImportState(payload))) {
    console.log(
      `[telegram] history run ${runId}: no longer active once its ${chats.length} conversations were listed`,
    );

    return { status: 'CANCELLED' };
  }

  await Promise.all(
    chats.map((chat) =>
      saveTelegramHistoryImportChatProgress({
        connectedAccountId,
        runId,
        chatId: chat.id,
        progress: { status: 'PENDING', chat },
      }),
    ),
  );
  await saveTelegramHistoryImportPlanning({
    ...payload,
    planning: {
      chatIds: chats.map((chat) => chat.id),
      // A sync that completes while the listing runs must still count as later than it
      listingStartedAt: new Date(invokedAt).toISOString(),
      planJobId: getTelegramPlanHistoryImportJobId(payload),
    },
  });
  await scheduleNextTelegramHistoryImportContacts({
    connectedAccountId,
    runId,
  });

  console.log(
    `[telegram] history run ${runId}: ${chats.length} conversations listed (last messages ${chats[0]?.last_message_timestamp ?? '-'} to ${chats[chats.length - 1]?.last_message_timestamp ?? '-'})`,
  );

  return { status: 'PLANNED', conversationCount: chats.length };
};

export const telegramPlanHistoryImportHandler = async (
  payload: TelegramPlanHistoryImportJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<TelegramPlanHistoryImportResult> => {
  const invokedAt = Date.now();
  const state =
    (await getActiveTelegramHistoryImportState(payload)) ??
    (await restoreOverwrittenTelegramHistoryImportRun(payload));

  if (!isDefined(state)) {
    console.log(
      `[telegram] history run ${payload.runId}: planning skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  // Only reading the import moves it on, so this reads it while nobody has the settings open
  if (!isDefined(payload.continuationIndex)) {
    await scheduleTelegramHistoryImportRefresh(payload);
  }

  try {
    return await planHistoryImport({ payload, state, invokedAt });
  } catch (error) {
    return failTelegramHistoryImportJob({
      error,
      context,
      logPrefix: `[telegram] history run ${payload.runId}: planning`,
      onFinalFailure: async (importError) => {
        if (!isDefined(await getActiveTelegramHistoryImportState(payload))) {
          return;
        }

        await saveTelegramHistoryImportPlanning({
          ...payload,
          planning: {
            ...(await getTelegramHistoryImportPlanning(payload)),
            error: importError,
          },
        });
      },
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-plan-history-import',
  description:
    'Waits for Telegram to hand over the history of a connection, lists its past conversations, most recent first, and starts importing their contacts one conversation after another.',
  timeoutSeconds: TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: 3,
  handler: telegramPlanHistoryImportHandler,
});
