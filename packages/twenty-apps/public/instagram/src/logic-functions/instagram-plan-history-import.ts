import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  getConnection,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/instagram-attachment-deadline-margin-milliseconds.constant';
import { INSTAGRAM_CHAT_OPTIONS_MAX_COUNT } from 'src/constants/instagram-chat-options-max-count.constant';
import { INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS } from 'src/constants/instagram-import-history-timeout-seconds.constant';
import { INSTAGRAM_INITIAL_SYNC_POLL_DELAY_MILLISECONDS } from 'src/constants/instagram-initial-sync-poll-delay-milliseconds.constant';
import { INSTAGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramPlanHistoryImportJobPayload } from 'src/logic-functions/types/instagram-plan-history-import-job-payload.type';
import { failInstagramHistoryImportJob } from 'src/logic-functions/utils/fail-instagram-history-import-job.util';
import { scheduleInstagramHistoryImportRefresh } from 'src/logic-functions/utils/schedule-instagram-history-import-refresh.util';
import { restoreOverwrittenInstagramHistoryImportRun } from 'src/logic-functions/utils/restore-overwritten-instagram-history-import-run.util';
import { getActiveInstagramHistoryImportState } from 'src/logic-functions/utils/get-active-instagram-history-import-state.util';
import { getInstagramPlanHistoryImportJobId } from 'src/logic-functions/utils/get-instagram-history-import-job-id.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { isInstagramInitialSyncInProgress } from 'src/logic-functions/utils/is-instagram-initial-sync-in-progress.util';
import {
  getInstagramHistoryImportPlanning,
  saveInstagramHistoryImportChatProgress,
  saveInstagramHistoryImportPlanning,
} from 'src/logic-functions/utils/instagram-history-import-kv.util';
import { scheduleNextInstagramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-instagram-history-import-contacts.util';
import { orderSelectedInstagramChatsByRecency } from 'src/logic-functions/utils/order-selected-instagram-chats-by-recency.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';
import {
  requestUnipile,
  UnipileRateLimitError,
} from 'src/unipile/utils/request-unipile.util';

type InstagramPlanHistoryImportResult = {
  status: 'CANCELLED' | 'PAUSED' | 'PLANNED';
  conversationCount?: number;
};

const pausePlanning = async ({
  payload,
  delayMs,
  isRateLimited,
}: {
  payload: InstagramPlanHistoryImportJobPayload;
  delayMs: number;
  isRateLimited: boolean;
}): Promise<InstagramPlanHistoryImportResult> => {
  const nextPayload = {
    ...payload,
    continuationIndex: (payload.continuationIndex ?? 0) + 1,
  };
  const planJobId = getInstagramPlanHistoryImportJobId(nextPayload);

  // Queued first: a planning naming a job that does not exist yet reads as a stalled run
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      INSTAGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [{ jobId: planJobId, payload: nextPayload }],
    delayMs,
  });
  await saveInstagramHistoryImportPlanning({
    ...payload,
    planning: {
      planJobId,
      // The settings page presents a resume date as an Instagram rate limit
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
  state: Pick<InstagramHistoryImportState, 'importPolicy' | 'conversationLimit'>;
  deadlineAtMs: number;
}): Promise<UnipileChat[]> => {
  if (state.importPolicy !== 'SELECTED') {
    return listMostRecentUnipileChats({
      accountId: unipileAccountId,
      limit: state.conversationLimit,
      deadlineAtMs,
    });
  }

  const { selectedChats } = await getInstagramSettings(connectedAccountId);
  const recentChats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    limit: INSTAGRAM_CHAT_OPTIONS_MAX_COUNT,
    deadlineAtMs,
  });
  const recentChatIds = new Set(recentChats.map(({ id }) => id));

  console.log(
    `[instagram] ${selectedChats.filter(({ id }) => recentChatIds.has(id)).length} of ${selectedChats.length} selected conversations are among the ${recentChats.length} most recent ones`,
  );

  return orderSelectedInstagramChatsByRecency({ selectedChats, recentChats });
};

const planHistoryImport = async ({
  payload,
  state,
  invokedAt,
}: {
  payload: InstagramPlanHistoryImportJobPayload;
  state: InstagramHistoryImportState;
  invokedAt: number;
}): Promise<InstagramPlanHistoryImportResult> => {
  const { connectedAccountId, runId } = payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Instagram connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    invokedAt +
    INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
    INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  let chats: UnipileChat[];

  try {
    const account = await requestUnipile(
      'get account',
      () => getUnipileAccount(unipileAccountId),
      { deadlineAtMs },
    );

    console.log(
      `[instagram] history run ${runId}: initial sync ${account.initial_sync?.status ?? 'unknown'} (started ${account.initial_sync?.started_at ?? '-'}, account created ${account.created_at})`,
    );

    if (isInstagramInitialSyncInProgress(account)) {
      console.log(
        `[instagram] history run ${runId}: waiting for the initial sync (${account.initial_sync?.status})`,
      );

      return pausePlanning({
        payload,
        delayMs: INSTAGRAM_INITIAL_SYNC_POLL_DELAY_MILLISECONDS,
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
      `[instagram] history run ${runId}: listing paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    return pausePlanning({
      payload,
      delayMs: error.retryAfterSeconds * 1000,
      isRateLimited: true,
    });
  }

  if (!isDefined(await getActiveInstagramHistoryImportState(payload))) {
    console.log(
      `[instagram] history run ${runId}: no longer active once its ${chats.length} conversations were listed`,
    );

    return { status: 'CANCELLED' };
  }

  await Promise.all(
    chats.map((chat) =>
      saveInstagramHistoryImportChatProgress({
        connectedAccountId,
        runId,
        chatId: chat.id,
        progress: { status: 'PENDING', chat },
      }),
    ),
  );
  await saveInstagramHistoryImportPlanning({
    ...payload,
    planning: {
      chatIds: chats.map((chat) => chat.id),
      // A sync that completes while the listing runs must still count as later than it
      listingStartedAt: new Date(invokedAt).toISOString(),
      planJobId: getInstagramPlanHistoryImportJobId(payload),
    },
  });
  await scheduleNextInstagramHistoryImportContacts({
    connectedAccountId,
    runId,
  });

  console.log(
    `[instagram] history run ${runId}: ${chats.length} conversations listed (last messages ${chats[0]?.last_message_timestamp ?? '-'} to ${chats[chats.length - 1]?.last_message_timestamp ?? '-'})`,
  );

  return { status: 'PLANNED', conversationCount: chats.length };
};

export const instagramPlanHistoryImportHandler = async (
  payload: InstagramPlanHistoryImportJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<InstagramPlanHistoryImportResult> => {
  const invokedAt = Date.now();
  const state =
    (await getActiveInstagramHistoryImportState(payload)) ??
    (await restoreOverwrittenInstagramHistoryImportRun(payload));

  if (!isDefined(state)) {
    console.log(
      `[instagram] history run ${payload.runId}: planning skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  // Only reading the import moves it on, so this reads it while nobody has the settings open
  if (!isDefined(payload.continuationIndex)) {
    await scheduleInstagramHistoryImportRefresh(payload);
  }

  try {
    return await planHistoryImport({ payload, state, invokedAt });
  } catch (error) {
    return failInstagramHistoryImportJob({
      error,
      context,
      logPrefix: `[instagram] history run ${payload.runId}: planning`,
      onFinalFailure: async (importError) => {
        if (!isDefined(await getActiveInstagramHistoryImportState(payload))) {
          return;
        }

        await saveInstagramHistoryImportPlanning({
          ...payload,
          planning: {
            ...(await getInstagramHistoryImportPlanning(payload)),
            error: importError,
          },
        });
      },
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_PLAN_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-plan-history-import',
  description:
    'Waits for Instagram to hand over the history of a connection, lists its past conversations, most recent first, and starts importing their contacts one conversation after another.',
  timeoutSeconds: INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: 3,
  handler: instagramPlanHistoryImportHandler,
});
