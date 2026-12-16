import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  listMessageChannels,
  reportConnectionAuthFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/telegram-attachments';
import {
  TELEGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  TELEGRAM_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS,
  TELEGRAM_WEBHOOK_RATE_LIMIT_RETRY_LIMIT,
} from 'src/constants/telegram-sync';
import { TELEGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramIngestResult } from 'src/logic-functions/types/telegram-ingest-result.type';
import { type TelegramIngestedMessage } from 'src/logic-functions/types/telegram-ingested-message.type';
import { type TelegramWebhookEventJobPayload } from 'src/logic-functions/types/telegram-webhook-event-job-payload.type';
import { type TelegramWebhookEventResult } from 'src/logic-functions/types/telegram-webhook-event-result.type';
import { emitTelegramMessageReceivedEvent } from 'src/logic-functions/utils/emit-telegram-message-received-event.util';
import { findTelegramConnectionByUnipileAccountId } from 'src/logic-functions/utils/find-telegram-connection-by-unipile-account-id.util';
import { getTelegramChatCounterparts } from 'src/logic-functions/utils/get-telegram-chat-counterparts.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { handleTelegramMessageRead } from 'src/logic-functions/utils/handle-telegram-message-read.util';
import { ingestTelegramMessages } from 'src/logic-functions/utils/ingest-telegram-messages.util';
import { isTransientTelegramError } from 'src/logic-functions/utils/is-transient-telegram-error.util';
import { isTelegramChatSelected } from 'src/logic-functions/utils/is-telegram-chat-selected.util';
import { isTelegramGroupChat } from 'src/logic-functions/utils/is-telegram-group-chat.util';
import { refreshTelegramHistoryImportState } from 'src/logic-functions/utils/refresh-telegram-history-import-state.util';
import { restartTelegramHistoryImport } from 'src/logic-functions/utils/restart-telegram-history-import.util';
import { softDeleteTelegramMessage } from 'src/logic-functions/utils/soft-delete-telegram-message.util';
import { withTelegramChatParticipants } from 'src/logic-functions/utils/with-telegram-chat-participants.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';
import { getUnipileMessageIfExists } from 'src/unipile/utils/get-unipile-message-if-exists.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

type TelegramMessageIngestion = TelegramWebhookEventResult & {
  accountTelegramHandle?: string;
  isGroupChat?: boolean;
  ingestedMessage?: TelegramIngestedMessage;
};

const NOT_IMPORTED_REASON_BY_SKIPPED_REASON: Record<
  NonNullable<TelegramIngestResult['skippedReason']>,
  string
> = {
  NOT_SELECTED: 'Conversation is not selected',
  NO_MESSAGES: 'Message carries no content',
  NO_HANDLE: 'Nobody in this chat has a Telegram username or user id',
  NO_CONTACT: 'Nobody in this chat is in Twenty',
};

const ingestUnipileMessage = async ({
  connectedAccountId,
  unipileAccountId,
  message,
  attachmentDeadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  message: UnipileMessage;
  attachmentDeadlineAtMs: number;
}): Promise<TelegramMessageIngestion> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getTelegramSettings(connectedAccountId);

  if (!isTelegramChatSelected({ settings, chatId: message.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const chat = await withTelegramChatParticipants({
    unipileAccountId,
    chat: await getUnipileChat({
      accountId: unipileAccountId,
      chatId: message.chat_id,
      deadlineAtMs: attachmentDeadlineAtMs,
    }),
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  const chatCounterparts = getTelegramChatCounterparts(chat);
  const counterparts =
    message.is_sender ||
    !isDefined(message.sender) ||
    chatCounterparts.some((user) => user.id === message.sender?.id)
      ? chatCounterparts
      : [...chatCounterparts, message.sender];

  const { ingestedMessageCount, skippedReason, ingestedMessages } =
    await ingestTelegramMessages({
      unipileAccountId,
      attachmentDeadlineAtMs,
      channel,
      settings,
      chat,
      counterparts,
      messages: [message],
    });

  if (ingestedMessageCount === 0) {
    return {
      handled: false,
      reason:
        NOT_IMPORTED_REASON_BY_SKIPPED_REASON[skippedReason ?? 'NO_MESSAGES'],
    };
  }

  return {
    handled: true,
    accountTelegramHandle: channel.handle,
    isGroupChat: isTelegramGroupChat(chat),
    ingestedMessage: ingestedMessages.find(
      ({ externalId }) => externalId === message.id,
    ),
  };
};

const handleNewMessage = async ({
  connectedAccountId,
  unipileAccountId,
  message,
  attachmentDeadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  message: UnipileMessage;
  attachmentDeadlineAtMs: number;
}): Promise<TelegramWebhookEventResult> => {
  const {
    handled,
    reason,
    accountTelegramHandle,
    isGroupChat,
    ingestedMessage,
  } = await ingestUnipileMessage({
    connectedAccountId,
    unipileAccountId,
    message,
    attachmentDeadlineAtMs,
  });

  if (
    !message.is_sender &&
    isDefined(accountTelegramHandle) &&
    isDefined(ingestedMessage)
  ) {
    await emitTelegramMessageReceivedEvent({
      connectedAccountId,
      accountTelegramHandle,
      isGroupChat: isGroupChat ?? false,
      ingestedMessage,
    });
  }

  return { handled, reason };
};

const handleEditedMessage = async ({
  connectedAccountId,
  unipileAccountId,
  message,
  attachmentDeadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  message: UnipileMessage;
  attachmentDeadlineAtMs: number;
}): Promise<TelegramWebhookEventResult> => {
  if (!message.is_edited) {
    return { handled: false, reason: 'Message was not edited' };
  }

  // A delayed or replayed edit event can carry an older text than the provider's
  const currentMessage = await getUnipileMessageIfExists({
    accountId: unipileAccountId,
    chatId: message.chat_id,
    messageId: message.id,
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  if (!isDefined(currentMessage) || currentMessage.is_deleted) {
    return { handled: false, reason: 'Message no longer exists' };
  }

  const { handled, reason } = await ingestUnipileMessage({
    connectedAccountId,
    unipileAccountId,
    message: {
      ...message,
      text: currentMessage.text,
      is_edited: currentMessage.is_edited,
    },
    attachmentDeadlineAtMs,
  });

  return { handled, reason };
};

const handleDeletedMessage = async ({
  connectedAccountId,
  message,
}: {
  connectedAccountId: string;
  message: Pick<UnipileMessage, 'id'>;
}): Promise<TelegramWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const isDeleted = await softDeleteTelegramMessage({
    messageChannelId: channel.id,
    messageExternalId: message.id,
  });

  return isDeleted
    ? { handled: true }
    : { handled: false, reason: 'Message is not in Twenty' };
};

const restartHistoryImportAfterInitialSync = async ({
  connectedAccountId,
  completedAt,
}: {
  connectedAccountId: string;
  completedAt: string;
}): Promise<TelegramWebhookEventResult> => {
  const historyImport =
    await refreshTelegramHistoryImportState(connectedAccountId);

  // A run only counts once it has listed its conversations: one that was saved but never queued must start again
  if (
    isDefined(historyImport?.listingStartedAt) &&
    Date.parse(historyImport.listingStartedAt) > Date.parse(completedAt)
  ) {
    return {
      handled: false,
      reason: 'History already listed after the initial sync',
    };
  }

  console.log(
    `[telegram] initial sync of connection ${connectedAccountId} completed at ${completedAt}: restarting the history import (run ${historyImport?.runId ?? '-'} is ${historyImport?.status ?? 'missing'}, listed at ${historyImport?.listingStartedAt ?? '-'})`,
  );

  await restartTelegramHistoryImport({
    connectedAccountId,
    settings: await getTelegramSettings(connectedAccountId),
  });

  return { handled: true };
};

const retryMessageReadLater = async ({
  event,
  delayMs,
}: {
  event: TelegramWebhookEventJobPayload;
  delayMs: number;
}): Promise<TelegramWebhookEventResult> => {
  const messageReadRetryCount = (event.messageReadRetryCount ?? 0) + 1;

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      TELEGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `telegram-webhook-event-${event.id}-message-read-${messageReadRetryCount}`,
        payload: { ...event, messageReadRetryCount },
      },
    ],
    delayMs,
  });

  return {
    handled: false,
    reason: `Message is not in Twenty yet, retried in ${delayMs / 1000}s`,
  };
};

const handleWebhookEvent = async (
  event: TelegramWebhookEventJobPayload,
): Promise<TelegramWebhookEventResult> => {
  const attachmentDeadlineAtMs =
    Date.now() +
    TELEGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS * 1000 -
    TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const connection = await findTelegramConnectionByUnipileAccountId(
    event.account_id,
  );

  if (!isDefined(connection)) {
    return { handled: false, reason: 'Unknown Telegram account' };
  }

  // Unipile also sends types the union does not list; they reach `default`.
  const eventType: string = event.type;

  switch (event.type) {
    case 'message.new':
      return handleNewMessage({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        message: event.payload,
        attachmentDeadlineAtMs,
      });
    case 'message.update':
      return handleEditedMessage({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        message: event.payload,
        attachmentDeadlineAtMs,
      });
    case 'message.delete':
      return handleDeletedMessage({
        connectedAccountId: connection.id,
        message: event.payload,
      });
    case 'message.receipt.read': {
      const { isMessageMissing, ...result } = await handleTelegramMessageRead({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        receipt: event.payload,
        deadlineAtMs: attachmentDeadlineAtMs,
      });

      // A receipt can beat the import of the message it is about
      const retryDelayMs =
        TELEGRAM_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS[
          event.messageReadRetryCount ?? 0
        ];

      return isMessageMissing && isDefined(retryDelayMs)
        ? retryMessageReadLater({ event, delayMs: retryDelayMs })
        : result;
    }
    case 'account.status.disconnected':
      await reportConnectionAuthFailure({
        connectionId: connection.id,
        reason: event.type,
      });

      return { handled: true };
    // authFailedAt only clears on reconnect; check-connection already reports this as interrupted
    case 'account.status.errored':
      return { handled: false, reason: 'Transient account error' };
    case 'account.initial_sync.completed':
      return restartHistoryImportAfterInitialSync({
        connectedAccountId: connection.id,
        completedAt: event.created_at,
      });
    default:
      return { handled: false, reason: `Unhandled event ${eventType}` };
  }
};

export const telegramHandleWebhookEventHandler = async (
  event: TelegramWebhookEventJobPayload,
): Promise<TelegramWebhookEventResult> => {
  try {
    const result = await handleWebhookEvent(event);

    if (!result.handled) {
      console.log(
        `[telegram] event ${event.id} (${event.type}) not handled: ${result.reason}`,
      );
    }

    return result;
  } catch (error) {
    const rateLimitRetryCount = event.rateLimitRetryCount ?? 0;

    // Queue retries all fire within seconds, before the limit resets
    if (
      error instanceof UnipileRateLimitError &&
      rateLimitRetryCount < TELEGRAM_WEBHOOK_RATE_LIMIT_RETRY_LIMIT
    ) {
      await enqueueJobs({
        logicFunctionUniversalIdentifier:
          TELEGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
        jobs: [
          {
            jobId: `telegram-webhook-event-${event.id}-rate-limit-${rateLimitRetryCount + 1}`,
            payload: {
              ...event,
              rateLimitRetryCount: rateLimitRetryCount + 1,
            },
          },
        ],
        delayMs: error.retryAfterSeconds * 1000,
      });

      return {
        handled: false,
        reason: `Rate limited, retried in ${error.retryAfterSeconds}s`,
      };
    }

    // Unipile already got its 200 and will not redeliver: only this error type gets the job retried
    if (isTransientTelegramError(error)) {
      throw new RetryableLogicFunctionError(
        error instanceof Error ? error.message : String(error),
      );
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-handle-webhook-event',
  description:
    'Imports new and edited Telegram messages into the connection message channel, soft-deletes the ones deleted in Telegram, emits the Message Received and Message Read workflow triggers, flags connections whose Telegram session ended and imports the history again once Telegram has handed it over.',
  timeoutSeconds: TELEGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  // Without it, an event enqueued again after a rate limit gets the enqueueJobs default of no retry
  retryLimit: 3,
  handler: telegramHandleWebhookEventHandler,
});
