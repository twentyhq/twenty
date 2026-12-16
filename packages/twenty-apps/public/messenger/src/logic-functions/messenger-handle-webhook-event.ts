import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  listMessageChannels,
  reportConnectionAuthFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/messenger-attachments.constant';
import {
  MESSENGER_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  MESSENGER_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS,
  MESSENGER_WEBHOOK_RATE_LIMIT_RETRY_LIMIT,
} from 'src/constants/messenger-messaging.constant';
import { MESSENGER_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerIngestResult } from 'src/logic-functions/types/messenger-ingest-result.type';
import { type MessengerIngestedMessage } from 'src/logic-functions/types/messenger-ingested-message.type';
import { type MessengerWebhookEventJobPayload } from 'src/logic-functions/types/messenger-webhook-event-job-payload.type';
import { type MessengerWebhookEventResult } from 'src/logic-functions/types/messenger-webhook-event-result.type';
import { emitMessengerMessageReceivedEvent } from 'src/logic-functions/utils/emit-messenger-message-received-event.util';
import { findMessengerConnectionByUnipileAccountId } from 'src/logic-functions/utils/find-messenger-connection-by-unipile-account-id.util';
import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { handleMessengerMessageRead } from 'src/logic-functions/utils/handle-messenger-message-read.util';
import { ingestMessengerMessages } from 'src/logic-functions/utils/ingest-messenger-messages.util';
import { isTransientMessengerError } from 'src/logic-functions/utils/is-transient-messenger-error.util';
import { isMessengerGroupChat } from 'src/logic-functions/utils/is-messenger-group-chat.util';
import { refreshMessengerHistoryImportState } from 'src/logic-functions/utils/refresh-messenger-history-import-state.util';
import { resolveMessengerWebhookChat } from 'src/logic-functions/utils/resolve-messenger-webhook-chat.util';
import { restartMessengerHistoryImport } from 'src/logic-functions/utils/restart-messenger-history-import.util';
import { softDeleteMessengerMessage } from 'src/logic-functions/utils/soft-delete-messenger-message.util';
import { withMessengerGroupParticipants } from 'src/logic-functions/utils/with-messenger-group-participants.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { getUnipileMessageIfExists } from 'src/unipile/utils/get-unipile-message-if-exists.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

type MessengerMessageIngestion = MessengerWebhookEventResult & {
  accountHandle?: string;
  isGroupChat?: boolean;
  ingestedMessage?: MessengerIngestedMessage;
};

const NOT_IMPORTED_REASON_BY_SKIPPED_REASON: Record<
  NonNullable<MessengerIngestResult['skippedReason']>,
  string
> = {
  NOT_SELECTED: 'Conversation is not selected',
  NO_MESSAGES: 'Message carries no content',
  NO_HANDLE: 'Messenger hides the username of the people in this chat',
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
}): Promise<MessengerMessageIngestion> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getMessengerSettings(connectedAccountId);

  const webhookChat = await resolveMessengerWebhookChat({
    unipileAccountId,
    settings,
    chatId: message.chat_id,
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  if (!isDefined(webhookChat)) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const chat = await withMessengerGroupParticipants({
    unipileAccountId,
    chat: webhookChat,
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  const chatCounterparts = getMessengerChatCounterparts(chat);
  const counterparts =
    message.is_sender ||
    !isDefined(message.sender) ||
    chatCounterparts.some((user) => user.id === message.sender?.id)
      ? chatCounterparts
      : [...chatCounterparts, message.sender];

  const { ingestedMessageCount, skippedReason, ingestedMessages } =
    await ingestMessengerMessages({
      unipileAccountId,
      attachmentDeadlineAtMs,
      channel,
      settings,
      chat,
      counterparts,
      messages: [{ ...message, chat_id: chat.id }],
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
    accountHandle: channel.handle,
    isGroupChat: isMessengerGroupChat(chat),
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
}): Promise<MessengerWebhookEventResult> => {
  const { handled, reason, accountHandle, isGroupChat, ingestedMessage } =
    await ingestUnipileMessage({
      connectedAccountId,
      unipileAccountId,
      message,
      attachmentDeadlineAtMs,
    });

  if (
    !message.is_sender &&
    isDefined(accountHandle) &&
    isDefined(ingestedMessage)
  ) {
    await emitMessengerMessageReceivedEvent({
      connectedAccountId,
      accountHandle,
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
}): Promise<MessengerWebhookEventResult> => {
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
}): Promise<MessengerWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const isDeleted = await softDeleteMessengerMessage({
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
}): Promise<MessengerWebhookEventResult> => {
  const historyImport =
    await refreshMessengerHistoryImportState(connectedAccountId);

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
    `[messenger] initial sync of connection ${connectedAccountId} completed at ${completedAt}: restarting the history import (run ${historyImport?.runId ?? '-'} is ${historyImport?.status ?? 'missing'}, listed at ${historyImport?.listingStartedAt ?? '-'})`,
  );

  await restartMessengerHistoryImport({
    connectedAccountId,
    settings: await getMessengerSettings(connectedAccountId),
  });

  return { handled: true };
};

const retryMessageReadLater = async ({
  event,
  delayMs,
}: {
  event: MessengerWebhookEventJobPayload;
  delayMs: number;
}): Promise<MessengerWebhookEventResult> => {
  const messageReadRetryCount = (event.messageReadRetryCount ?? 0) + 1;

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      MESSENGER_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `messenger-webhook-event-${event.id}-message-read-${messageReadRetryCount}`,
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
  event: MessengerWebhookEventJobPayload,
): Promise<MessengerWebhookEventResult> => {
  const attachmentDeadlineAtMs =
    Date.now() +
    MESSENGER_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS * 1000 -
    MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const connection = await findMessengerConnectionByUnipileAccountId(
    event.account_id,
  );

  if (!isDefined(connection)) {
    return { handled: false, reason: 'Unknown Messenger account' };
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
      const { isMessageMissing, ...result } = await handleMessengerMessageRead({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        receipt: event.payload,
        deadlineAtMs: attachmentDeadlineAtMs,
      });

      // A receipt can beat the import of the message it is about
      const retryDelayMs =
        MESSENGER_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS[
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

export const messengerHandleWebhookEventHandler = async (
  event: MessengerWebhookEventJobPayload,
): Promise<MessengerWebhookEventResult> => {
  try {
    const result = await handleWebhookEvent(event);

    if (!result.handled) {
      console.log(
        `[messenger] event ${event.id} (${event.type}) not handled: ${result.reason}`,
      );
    }

    return result;
  } catch (error) {
    const rateLimitRetryCount = event.rateLimitRetryCount ?? 0;

    // Queue retries all fire within seconds, before the limit resets
    if (
      error instanceof UnipileRateLimitError &&
      rateLimitRetryCount < MESSENGER_WEBHOOK_RATE_LIMIT_RETRY_LIMIT
    ) {
      await enqueueJobs({
        logicFunctionUniversalIdentifier:
          MESSENGER_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
        jobs: [
          {
            jobId: `messenger-webhook-event-${event.id}-rate-limit-${rateLimitRetryCount + 1}`,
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
    if (isTransientMessengerError(error)) {
      throw new RetryableLogicFunctionError(
        error instanceof Error ? error.message : String(error),
      );
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messenger-handle-webhook-event',
  description:
    'Imports new and edited Messenger messages into the connection message channel, soft-deletes the ones deleted in Messenger, emits the Message Received and Message Read workflow triggers, flags connections signed out of Messenger and imports the history again once Messenger has handed it over.',
  timeoutSeconds: MESSENGER_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  // Without it, an event enqueued again after a rate limit gets the enqueueJobs default of no retry
  retryLimit: 3,
  handler: messengerHandleWebhookEventHandler,
});
