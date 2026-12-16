import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  getConnection,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/messenger-attachments.constant';
import { MESSENGER_CHAT_OPTIONS_MAX_COUNT } from 'src/constants/messenger-settings.constant';
import {
  MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS,
  MESSENGER_INITIAL_SYNC_POLL_DELAY_MILLISECONDS,
} from 'src/constants/messenger-history-import.constant';
import { MESSENGER_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerPlanHistoryImportJobPayload } from 'src/logic-functions/types/messenger-plan-history-import-job-payload.type';
import { failMessengerHistoryImportJob } from 'src/logic-functions/utils/fail-messenger-history-import-job.util';
import { scheduleMessengerHistoryImportRefresh } from 'src/logic-functions/utils/schedule-messenger-history-import-refresh.util';
import { restoreOverwrittenMessengerHistoryImportRun } from 'src/logic-functions/utils/restore-overwritten-messenger-history-import-run.util';
import { getActiveMessengerHistoryImportState } from 'src/logic-functions/utils/get-active-messenger-history-import-state.util';
import { getMessengerPlanHistoryImportJobId } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { isMessengerInitialSyncInProgress } from 'src/logic-functions/utils/is-messenger-initial-sync-in-progress.util';
import {
  getMessengerHistoryImportPlanning,
  saveMessengerHistoryImportChatProgress,
  saveMessengerHistoryImportPlanning,
} from 'src/logic-functions/utils/messenger-history-import-kv.util';
import { scheduleNextMessengerHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-messenger-history-import-contacts.util';
import { orderSelectedMessengerChatsByRecency } from 'src/logic-functions/utils/order-selected-messenger-chats-by-recency.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';
import {
  requestUnipile,
  UnipileRateLimitError,
} from 'src/unipile/utils/request-unipile.util';

type MessengerPlanHistoryImportResult = {
  status: 'CANCELLED' | 'PAUSED' | 'PLANNED';
  conversationCount?: number;
};

const pausePlanning = async ({
  payload,
  delayMs,
  isRateLimited,
}: {
  payload: MessengerPlanHistoryImportJobPayload;
  delayMs: number;
  isRateLimited: boolean;
}): Promise<MessengerPlanHistoryImportResult> => {
  const nextPayload = {
    ...payload,
    continuationIndex: (payload.continuationIndex ?? 0) + 1,
  };
  const planJobId = getMessengerPlanHistoryImportJobId(nextPayload);

  // Queued first: a planning naming a job that does not exist yet reads as a stalled run
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      MESSENGER_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [{ jobId: planJobId, payload: nextPayload }],
    delayMs,
  });
  await saveMessengerHistoryImportPlanning({
    ...payload,
    planning: {
      planJobId,
      // The settings page presents a resume date as a Messenger rate limit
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
  state: Pick<
    MessengerHistoryImportState,
    'importPolicy' | 'conversationLimit'
  >;
  deadlineAtMs: number;
}): Promise<UnipileChat[]> => {
  if (state.importPolicy !== 'SELECTED') {
    return listMostRecentUnipileChats({
      accountId: unipileAccountId,
      limit: state.conversationLimit,
      deadlineAtMs,
    });
  }

  const { selectedChats } = await getMessengerSettings(connectedAccountId);
  const recentChats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    limit: MESSENGER_CHAT_OPTIONS_MAX_COUNT,
    deadlineAtMs,
  });
  const recentChatIds = new Set(recentChats.map(({ id }) => id));

  console.log(
    `[messenger] ${selectedChats.filter(({ id }) => recentChatIds.has(id)).length} of ${selectedChats.length} selected conversations are among the ${recentChats.length} most recent ones`,
  );

  return orderSelectedMessengerChatsByRecency({ selectedChats, recentChats });
};

const planHistoryImport = async ({
  payload,
  state,
  invokedAt,
}: {
  payload: MessengerPlanHistoryImportJobPayload;
  state: MessengerHistoryImportState;
  invokedAt: number;
}): Promise<MessengerPlanHistoryImportResult> => {
  const { connectedAccountId, runId } = payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Messenger connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    invokedAt +
    MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
    MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  let chats: UnipileChat[];

  try {
    const account = await requestUnipile(
      'get account',
      () => getUnipileAccount(unipileAccountId),
      { deadlineAtMs },
    );

    console.log(
      `[messenger] history run ${runId}: initial sync ${account.initial_sync?.status ?? 'unknown'} (started ${account.initial_sync?.started_at ?? '-'}, account created ${account.created_at})`,
    );

    if (isMessengerInitialSyncInProgress(account)) {
      console.log(
        `[messenger] history run ${runId}: waiting for the initial sync (${account.initial_sync?.status})`,
      );

      return pausePlanning({
        payload,
        delayMs: MESSENGER_INITIAL_SYNC_POLL_DELAY_MILLISECONDS,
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
      `[messenger] history run ${runId}: listing paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    return pausePlanning({
      payload,
      delayMs: error.retryAfterSeconds * 1000,
      isRateLimited: true,
    });
  }

  if (!isDefined(await getActiveMessengerHistoryImportState(payload))) {
    console.log(
      `[messenger] history run ${runId}: no longer active once its ${chats.length} conversations were listed`,
    );

    return { status: 'CANCELLED' };
  }

  await Promise.all(
    chats.map((chat) =>
      saveMessengerHistoryImportChatProgress({
        connectedAccountId,
        runId,
        chatId: chat.id,
        progress: { status: 'PENDING', chat },
      }),
    ),
  );
  await saveMessengerHistoryImportPlanning({
    ...payload,
    planning: {
      chatIds: chats.map((chat) => chat.id),
      // A sync that completes while the listing runs must still count as later than it
      listingStartedAt: new Date(invokedAt).toISOString(),
      planJobId: getMessengerPlanHistoryImportJobId(payload),
    },
  });
  await scheduleNextMessengerHistoryImportContacts({
    connectedAccountId,
    runId,
  });

  console.log(
    `[messenger] history run ${runId}: ${chats.length} conversations listed (last messages ${chats[0]?.last_message_timestamp ?? '-'} to ${chats[chats.length - 1]?.last_message_timestamp ?? '-'})`,
  );

  return { status: 'PLANNED', conversationCount: chats.length };
};

export const messengerPlanHistoryImportHandler = async (
  payload: MessengerPlanHistoryImportJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<MessengerPlanHistoryImportResult> => {
  const invokedAt = Date.now();
  const state =
    (await getActiveMessengerHistoryImportState(payload)) ??
    (await restoreOverwrittenMessengerHistoryImportRun(payload));

  if (!isDefined(state)) {
    console.log(
      `[messenger] history run ${payload.runId}: planning skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  // Only reading the import moves it on, so this reads it while nobody has the settings open
  if (!isDefined(payload.continuationIndex)) {
    await scheduleMessengerHistoryImportRefresh(payload);
  }

  try {
    return await planHistoryImport({ payload, state, invokedAt });
  } catch (error) {
    return failMessengerHistoryImportJob({
      error,
      context,
      logPrefix: `[messenger] history run ${payload.runId}: planning`,
      onFinalFailure: async (importError) => {
        if (!isDefined(await getActiveMessengerHistoryImportState(payload))) {
          return;
        }

        await saveMessengerHistoryImportPlanning({
          ...payload,
          planning: {
            ...(await getMessengerHistoryImportPlanning(payload)),
            error: importError,
          },
        });
      },
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'messenger-plan-history-import',
  description:
    'Waits for Messenger to hand over the history of a connection, lists its past conversations, most recent first, and starts importing their contacts one conversation after another.',
  timeoutSeconds: MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: 3,
  handler: messengerPlanHistoryImportHandler,
});
