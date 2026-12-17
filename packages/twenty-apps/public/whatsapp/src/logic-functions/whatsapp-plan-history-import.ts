import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  getConnection,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-attachment-deadline-margin-milliseconds.constant';
import { WHATSAPP_CHAT_OPTIONS_MAX_COUNT } from 'src/constants/whatsapp-chat-options-max-count.constant';
import { WHATSAPP_IMPORT_HISTORY_TIMEOUT_SECONDS } from 'src/constants/whatsapp-import-history-timeout-seconds.constant';
import { WHATSAPP_INITIAL_SYNC_POLL_DELAY_MILLISECONDS } from 'src/constants/whatsapp-initial-sync-poll-delay-milliseconds.constant';
import { WHATSAPP_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappPlanHistoryImportJobPayload } from 'src/logic-functions/types/whatsapp-plan-history-import-job-payload.type';
import { failWhatsappHistoryImportJob } from 'src/logic-functions/utils/fail-whatsapp-history-import-job.util';
import { scheduleWhatsappHistoryImportRefresh } from 'src/logic-functions/utils/schedule-whatsapp-history-import-refresh.util';
import { restoreOverwrittenWhatsappHistoryImportRun } from 'src/logic-functions/utils/restore-overwritten-whatsapp-history-import-run.util';
import { getActiveWhatsappHistoryImportState } from 'src/logic-functions/utils/get-active-whatsapp-history-import-state.util';
import { getWhatsappPlanHistoryImportJobId } from 'src/logic-functions/utils/get-whatsapp-history-import-job-id.util';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { isWhatsappInitialSyncInProgress } from 'src/logic-functions/utils/is-whatsapp-initial-sync-in-progress.util';
import {
  getWhatsappHistoryImportPlanning,
  saveWhatsappHistoryImportChatProgress,
  saveWhatsappHistoryImportPlanning,
} from 'src/logic-functions/utils/whatsapp-history-import-kv.util';
import { scheduleNextWhatsappHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-whatsapp-history-import-contacts.util';
import { orderSelectedWhatsappChatsByRecency } from 'src/logic-functions/utils/order-selected-whatsapp-chats-by-recency.util';
import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';
import {
  requestUnipile,
  UnipileRateLimitError,
} from 'src/unipile/utils/request-unipile.util';

type WhatsappPlanHistoryImportResult = {
  status: 'CANCELLED' | 'PAUSED' | 'PLANNED';
  conversationCount?: number;
};

const pausePlanning = async ({
  payload,
  delayMs,
  isRateLimited,
}: {
  payload: WhatsappPlanHistoryImportJobPayload;
  delayMs: number;
  isRateLimited: boolean;
}): Promise<WhatsappPlanHistoryImportResult> => {
  const nextPayload = {
    ...payload,
    continuationIndex: (payload.continuationIndex ?? 0) + 1,
  };
  const planJobId = getWhatsappPlanHistoryImportJobId(nextPayload);

  // Queued first: a planning naming a job that does not exist yet reads as a stalled run
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      WHATSAPP_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [{ jobId: planJobId, payload: nextPayload }],
    delayMs,
  });
  await saveWhatsappHistoryImportPlanning({
    ...payload,
    planning: {
      planJobId,
      // The settings page presents a resume date as a WhatsApp rate limit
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
  state: Pick<WhatsappHistoryImportState, 'importPolicy' | 'conversationLimit'>;
  deadlineAtMs: number;
}): Promise<UnipileChat[]> => {
  if (state.importPolicy !== 'SELECTED') {
    return listMostRecentUnipileChats({
      accountId: unipileAccountId,
      limit: state.conversationLimit,
      deadlineAtMs,
    });
  }

  const { selectedChats } = await getWhatsappSettings(connectedAccountId);
  const recentChats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    limit: WHATSAPP_CHAT_OPTIONS_MAX_COUNT,
    deadlineAtMs,
  });
  const recentChatIds = new Set(recentChats.map(({ id }) => id));

  console.log(
    `[whatsapp] ${selectedChats.filter(({ id }) => recentChatIds.has(id)).length} of ${selectedChats.length} selected conversations are among the ${recentChats.length} most recent ones`,
  );

  return orderSelectedWhatsappChatsByRecency({ selectedChats, recentChats });
};

const planHistoryImport = async ({
  payload,
  state,
  invokedAt,
}: {
  payload: WhatsappPlanHistoryImportJobPayload;
  state: WhatsappHistoryImportState;
  invokedAt: number;
}): Promise<WhatsappPlanHistoryImportResult> => {
  const { connectedAccountId, runId } = payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `WhatsApp connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    invokedAt +
    WHATSAPP_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
    WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  let chats: UnipileChat[];

  try {
    const account = await requestUnipile(
      'get account',
      () => getUnipileAccount(unipileAccountId),
      { deadlineAtMs },
    );

    console.log(
      `[whatsapp] history run ${runId}: initial sync ${account.initial_sync?.status ?? 'unknown'} (started ${account.initial_sync?.started_at ?? '-'}, account created ${account.created_at})`,
    );

    if (isWhatsappInitialSyncInProgress(account)) {
      console.log(
        `[whatsapp] history run ${runId}: waiting for the initial sync (${account.initial_sync?.status})`,
      );

      return pausePlanning({
        payload,
        delayMs: WHATSAPP_INITIAL_SYNC_POLL_DELAY_MILLISECONDS,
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
      `[whatsapp] history run ${runId}: listing paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    return pausePlanning({
      payload,
      delayMs: error.retryAfterSeconds * 1000,
      isRateLimited: true,
    });
  }

  if (!isDefined(await getActiveWhatsappHistoryImportState(payload))) {
    console.log(
      `[whatsapp] history run ${runId}: no longer active once its ${chats.length} conversations were listed`,
    );

    return { status: 'CANCELLED' };
  }

  await Promise.all(
    chats.map((chat) =>
      saveWhatsappHistoryImportChatProgress({
        connectedAccountId,
        runId,
        chatId: chat.id,
        progress: { status: 'PENDING', chat },
      }),
    ),
  );
  await saveWhatsappHistoryImportPlanning({
    ...payload,
    planning: {
      chatIds: chats.map((chat) => chat.id),
      // A sync that completes while the listing runs must still count as later than it
      listingStartedAt: new Date(invokedAt).toISOString(),
      planJobId: getWhatsappPlanHistoryImportJobId(payload),
    },
  });
  await scheduleNextWhatsappHistoryImportContacts({
    connectedAccountId,
    runId,
  });

  console.log(
    `[whatsapp] history run ${runId}: ${chats.length} conversations listed (last messages ${chats[0]?.last_message_timestamp ?? '-'} to ${chats[chats.length - 1]?.last_message_timestamp ?? '-'})`,
  );

  return { status: 'PLANNED', conversationCount: chats.length };
};

export const whatsappPlanHistoryImportHandler = async (
  payload: WhatsappPlanHistoryImportJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<WhatsappPlanHistoryImportResult> => {
  const invokedAt = Date.now();
  const state =
    (await getActiveWhatsappHistoryImportState(payload)) ??
    (await restoreOverwrittenWhatsappHistoryImportRun(payload));

  if (!isDefined(state)) {
    console.log(
      `[whatsapp] history run ${payload.runId}: planning skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  // Only reading the import moves it on, so this reads it while nobody has the settings open
  if (!isDefined(payload.continuationIndex)) {
    await scheduleWhatsappHistoryImportRefresh(payload);
  }

  try {
    return await planHistoryImport({ payload, state, invokedAt });
  } catch (error) {
    return failWhatsappHistoryImportJob({
      error,
      context,
      logPrefix: `[whatsapp] history run ${payload.runId}: planning`,
      onFinalFailure: async (importError) => {
        if (!isDefined(await getActiveWhatsappHistoryImportState(payload))) {
          return;
        }

        await saveWhatsappHistoryImportPlanning({
          ...payload,
          planning: {
            ...(await getWhatsappHistoryImportPlanning(payload)),
            error: importError,
          },
        });
      },
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-plan-history-import',
  description:
    'Waits for WhatsApp to hand over the history of a connection, lists its past conversations, most recent first, and starts importing their contacts one conversation after another.',
  timeoutSeconds: WHATSAPP_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: 3,
  handler: whatsappPlanHistoryImportHandler,
});
