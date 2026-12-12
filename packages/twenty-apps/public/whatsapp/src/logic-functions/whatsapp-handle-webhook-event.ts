import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  listMessageChannels,
  reportConnectionAuthFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-attachment-deadline-margin-milliseconds.constant';
import { WHATSAPP_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS } from 'src/constants/whatsapp-handle-webhook-event-timeout-seconds.constant';
import { WHATSAPP_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { WHATSAPP_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS } from 'src/constants/whatsapp-message-read-retry-delays-milliseconds.constant';
import { WHATSAPP_WEBHOOK_RATE_LIMIT_RETRY_LIMIT } from 'src/constants/whatsapp-webhook-rate-limit-retry-limit.constant';
import { type WhatsappIngestResult } from 'src/logic-functions/types/whatsapp-ingest-result.type';
import { type WhatsappIngestedMessage } from 'src/logic-functions/types/whatsapp-ingested-message.type';
import { type WhatsappWebhookEventJobPayload } from 'src/logic-functions/types/whatsapp-webhook-event-job-payload.type';
import { emitWhatsappMessageReadEvent } from 'src/logic-functions/utils/emit-whatsapp-message-read-event.util';
import { emitWhatsappMessageReceivedEvent } from 'src/logic-functions/utils/emit-whatsapp-message-received-event.util';
import { findWhatsappConnectionByUnipileAccountId } from 'src/logic-functions/utils/find-whatsapp-connection-by-unipile-account-id.util';
import { findWhatsappMessageByExternalId } from 'src/logic-functions/utils/find-whatsapp-message-by-external-id.util';
import { getWhatsappChatCounterparts } from 'src/logic-functions/utils/get-whatsapp-chat-counterparts.util';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { ingestWhatsappMessages } from 'src/logic-functions/utils/ingest-whatsapp-messages.util';
import { isTransientWhatsappError } from 'src/logic-functions/utils/is-transient-whatsapp-error.util';
import { isWhatsappChatSelected } from 'src/logic-functions/utils/is-whatsapp-chat-selected.util';
import { isWhatsappGroupChat } from 'src/logic-functions/utils/is-whatsapp-group-chat.util';
import { refreshWhatsappHistoryImportState } from 'src/logic-functions/utils/refresh-whatsapp-history-import-state.util';
import { restartWhatsappHistoryImport } from 'src/logic-functions/utils/restart-whatsapp-history-import.util';
import { withWhatsappGroupParticipants } from 'src/logic-functions/utils/with-whatsapp-group-participants.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageReadReceipt } from 'src/unipile/types/unipile-message-read-receipt.type';
import { type UnipileWebhookEvent } from 'src/unipile/types/unipile-webhook-event.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

type WhatsappWebhookEventResult = {
  handled: boolean;
  reason?: string;
  isMessageMissing?: true;
};

type WhatsappMessageIngestion = WhatsappWebhookEventResult & {
  accountPhoneNumber?: string;
  isGroupChat?: boolean;
  ingestedMessage?: WhatsappIngestedMessage;
};

const NOT_IMPORTED_REASON_BY_SKIPPED_REASON: Record<
  NonNullable<WhatsappIngestResult['skippedReason']>,
  string
> = {
  NOT_SELECTED: 'Conversation is not selected',
  NO_MESSAGES: 'Message carries no content',
  NO_PHONE: 'WhatsApp hides the phone number of the people in this chat',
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
}): Promise<WhatsappMessageIngestion> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getWhatsappSettings(connectedAccountId);

  if (!isWhatsappChatSelected({ settings, chatId: message.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const chat = await withWhatsappGroupParticipants({
    unipileAccountId,
    chat: await getUnipileChat({
      accountId: unipileAccountId,
      chatId: message.chat_id,
      deadlineAtMs: attachmentDeadlineAtMs,
    }),
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  const chatCounterparts = getWhatsappChatCounterparts(chat);
  const counterparts =
    message.is_sender ||
    !isDefined(message.sender) ||
    chatCounterparts.some((user) => user.id === message.sender?.id)
      ? chatCounterparts
      : [...chatCounterparts, message.sender];

  const { ingestedMessageCount, skippedReason, ingestedMessages } =
    await ingestWhatsappMessages({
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
    accountPhoneNumber: channel.handle,
    isGroupChat: isWhatsappGroupChat(chat),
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
}): Promise<WhatsappWebhookEventResult> => {
  const { handled, reason, accountPhoneNumber, isGroupChat, ingestedMessage } =
    await ingestUnipileMessage({
      connectedAccountId,
      unipileAccountId,
      message,
      attachmentDeadlineAtMs,
    });

  if (
    !message.is_sender &&
    isDefined(accountPhoneNumber) &&
    isDefined(ingestedMessage)
  ) {
    await emitWhatsappMessageReceivedEvent({
      connectedAccountId,
      accountPhoneNumber,
      isGroupChat: isGroupChat ?? false,
      ingestedMessage,
    });
  }

  return { handled, reason };
};

const handleMessageRead = async ({
  connectedAccountId,
  unipileAccountId,
  receipt,
  attachmentDeadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  receipt: UnipileMessageReadReceipt;
  attachmentDeadlineAtMs: number;
}): Promise<WhatsappWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getWhatsappSettings(connectedAccountId);

  if (!isWhatsappChatSelected({ settings, chatId: receipt.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const message = await findWhatsappMessageByExternalId({
    messageChannelId: channel.id,
    messageExternalId: receipt.message_id,
  });

  if (!isDefined(message)) {
    return {
      handled: false,
      reason: 'Read message is not in Twenty',
      isMessageMissing: true,
    };
  }

  if (!message.isOutgoing) {
    return {
      handled: false,
      reason: 'Read message was not sent by the account',
    };
  }

  const chat = await getUnipileChat({
    accountId: unipileAccountId,
    chatId: receipt.chat_id,
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  await emitWhatsappMessageReadEvent({
    connectedAccountId,
    accountPhoneNumber: channel.handle,
    isGroupChat: isWhatsappGroupChat(chat),
    ingestedMessage: message,
    readerUserId: receipt.user_id,
    readAt: receipt.timestamp,
  });

  return { handled: true };
};

const restartHistoryImportAfterInitialSync = async ({
  connectedAccountId,
  completedAt,
}: {
  connectedAccountId: string;
  completedAt: string;
}): Promise<WhatsappWebhookEventResult> => {
  const historyImport =
    await refreshWhatsappHistoryImportState(connectedAccountId);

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
    `[whatsapp] initial sync of connection ${connectedAccountId} completed at ${completedAt}: restarting the history import (run ${historyImport?.runId ?? '-'} is ${historyImport?.status ?? 'missing'}, listed at ${historyImport?.listingStartedAt ?? '-'})`,
  );

  await restartWhatsappHistoryImport({
    connectedAccountId,
    settings: await getWhatsappSettings(connectedAccountId),
  });

  return { handled: true };
};

const handleWebhookEvent = async (
  event: UnipileWebhookEvent,
): Promise<WhatsappWebhookEventResult> => {
  const attachmentDeadlineAtMs =
    Date.now() +
    WHATSAPP_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS * 1000 -
    WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const connection = await findWhatsappConnectionByUnipileAccountId(
    event.account_id,
  );

  if (!isDefined(connection)) {
    return { handled: false, reason: 'Unknown WhatsApp account' };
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
    case 'message.receipt.read':
      return handleMessageRead({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        receipt: event.payload,
        attachmentDeadlineAtMs,
      });
    case 'account.status.disconnected':
    case 'account.status.errored':
      await reportConnectionAuthFailure({
        connectionId: connection.id,
        reason: event.type,
      });

      return { handled: true };
    case 'account.initial_sync.completed':
      return restartHistoryImportAfterInitialSync({
        connectedAccountId: connection.id,
        completedAt: event.created_at,
      });
    default:
      return { handled: false, reason: `Unhandled event ${eventType}` };
  }
};

const retryReadReceiptLater = async (
  event: WhatsappWebhookEventJobPayload,
): Promise<WhatsappWebhookEventResult | undefined> => {
  const missingMessageRetryCount = event.missingMessageRetryCount ?? 0;
  const delayMs =
    WHATSAPP_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS[missingMessageRetryCount];

  if (!isDefined(delayMs)) {
    return undefined;
  }

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      WHATSAPP_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `whatsapp-webhook-event-${event.id}-missing-message-${missingMessageRetryCount + 1}`,
        payload: {
          ...event,
          missingMessageRetryCount: missingMessageRetryCount + 1,
        },
      },
    ],
    delayMs,
  });

  return {
    handled: false,
    reason: `Read message is not in Twenty yet, retried in ${delayMs / 1000}s`,
  };
};

export const whatsappHandleWebhookEventHandler = async (
  event: WhatsappWebhookEventJobPayload,
): Promise<WhatsappWebhookEventResult> => {
  try {
    const handledResult = await handleWebhookEvent(event);
    const result =
      handledResult.isMessageMissing === true
        ? ((await retryReadReceiptLater(event)) ?? handledResult)
        : handledResult;

    if (!result.handled) {
      console.log(
        `[whatsapp] event ${event.id} (${event.type}) not handled: ${result.reason}`,
      );
    }

    return result;
  } catch (error) {
    const rateLimitRetryCount = event.rateLimitRetryCount ?? 0;

    // Queue retries all fire within seconds, before the limit resets
    if (
      error instanceof UnipileRateLimitError &&
      rateLimitRetryCount < WHATSAPP_WEBHOOK_RATE_LIMIT_RETRY_LIMIT
    ) {
      await enqueueJobs({
        logicFunctionUniversalIdentifier:
          WHATSAPP_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
        jobs: [
          {
            jobId: `whatsapp-webhook-event-${event.id}-rate-limit-${rateLimitRetryCount + 1}`,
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
    if (isTransientWhatsappError(error)) {
      throw new RetryableLogicFunctionError(
        error instanceof Error ? error.message : String(error),
      );
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-handle-webhook-event',
  description:
    'Imports new WhatsApp messages into the connection message channel, emits the Message Received and Message Read workflow triggers, flags connections unlinked from the phone and imports the history again once WhatsApp has handed it over.',
  timeoutSeconds: WHATSAPP_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  // Without it, an event enqueued again after a rate limit gets the enqueueJobs default of no retry
  retryLimit: 3,
  handler: whatsappHandleWebhookEventHandler,
});
