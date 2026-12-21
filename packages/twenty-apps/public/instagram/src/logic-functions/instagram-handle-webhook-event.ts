import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  listMessageChannels,
  reportConnectionAuthFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/instagram-attachments.constant';
import {
  INSTAGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  INSTAGRAM_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS,
  INSTAGRAM_WEBHOOK_RATE_LIMIT_RETRY_LIMIT,
} from 'src/constants/instagram-messaging.constant';
import { INSTAGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramIngestResult } from 'src/logic-functions/types/instagram-ingest-result.type';
import { type InstagramIngestedMessage } from 'src/logic-functions/types/instagram-ingested-message.type';
import { type InstagramWebhookEventJobPayload } from 'src/logic-functions/types/instagram-webhook-event-job-payload.type';
import { type InstagramWebhookEventResult } from 'src/logic-functions/types/instagram-webhook-event-result.type';
import { emitInstagramMessageReceivedEvent } from 'src/logic-functions/utils/emit-instagram-message-received-event.util';
import { findInstagramConnectionByUnipileAccountId } from 'src/logic-functions/utils/find-instagram-connection-by-unipile-account-id.util';
import { getInstagramChatCounterparts } from 'src/logic-functions/utils/get-instagram-chat-counterparts.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { handleInstagramMessageRead } from 'src/logic-functions/utils/handle-instagram-message-read.util';
import { ingestInstagramMessages } from 'src/logic-functions/utils/ingest-instagram-messages.util';
import { isTransientInstagramError } from 'src/logic-functions/utils/is-transient-instagram-error.util';
import { isInstagramChatSelected } from 'src/logic-functions/utils/is-instagram-chat-selected.util';
import { isInstagramGroupChat } from 'src/logic-functions/utils/is-instagram-group-chat.util';
import { refreshInstagramHistoryImportState } from 'src/logic-functions/utils/refresh-instagram-history-import-state.util';
import { restartInstagramHistoryImport } from 'src/logic-functions/utils/restart-instagram-history-import.util';
import { softDeleteInstagramMessage } from 'src/logic-functions/utils/soft-delete-instagram-message.util';
import { withInstagramGroupParticipants } from 'src/logic-functions/utils/with-instagram-group-participants.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';
import { getUnipileMessageIfExists } from 'src/unipile/utils/get-unipile-message-if-exists.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

type InstagramMessageIngestion = InstagramWebhookEventResult & {
  accountHandle?: string;
  isGroupChat?: boolean;
  ingestedMessage?: InstagramIngestedMessage;
};

const NOT_IMPORTED_REASON_BY_SKIPPED_REASON: Record<
  NonNullable<InstagramIngestResult['skippedReason']>,
  string
> = {
  NOT_SELECTED: 'Conversation is not selected',
  NO_MESSAGES: 'Message carries no content',
  NO_HANDLE: 'Instagram hides the username of the people in this chat',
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
}): Promise<InstagramMessageIngestion> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getInstagramSettings(connectedAccountId);

  if (!isInstagramChatSelected({ settings, chatId: message.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const chat = await withInstagramGroupParticipants({
    unipileAccountId,
    chat: await getUnipileChat({
      accountId: unipileAccountId,
      chatId: message.chat_id,
      deadlineAtMs: attachmentDeadlineAtMs,
    }),
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  const chatCounterparts = getInstagramChatCounterparts(chat);
  const counterparts =
    message.is_sender ||
    !isDefined(message.sender) ||
    chatCounterparts.some((user) => user.id === message.sender?.id)
      ? chatCounterparts
      : [...chatCounterparts, message.sender];

  const { ingestedMessageCount, skippedReason, ingestedMessages } =
    await ingestInstagramMessages({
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
    accountHandle: channel.handle,
    isGroupChat: isInstagramGroupChat(chat),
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
}): Promise<InstagramWebhookEventResult> => {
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
    await emitInstagramMessageReceivedEvent({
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
}): Promise<InstagramWebhookEventResult> => {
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
}): Promise<InstagramWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const isDeleted = await softDeleteInstagramMessage({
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
}): Promise<InstagramWebhookEventResult> => {
  const historyImport =
    await refreshInstagramHistoryImportState(connectedAccountId);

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
    `[instagram] initial sync of connection ${connectedAccountId} completed at ${completedAt}: restarting the history import (run ${historyImport?.runId ?? '-'} is ${historyImport?.status ?? 'missing'}, listed at ${historyImport?.listingStartedAt ?? '-'})`,
  );

  await restartInstagramHistoryImport({
    connectedAccountId,
    settings: await getInstagramSettings(connectedAccountId),
  });

  return { handled: true };
};

const retryMessageReadLater = async ({
  event,
  delayMs,
}: {
  event: InstagramWebhookEventJobPayload;
  delayMs: number;
}): Promise<InstagramWebhookEventResult> => {
  const messageReadRetryCount = (event.messageReadRetryCount ?? 0) + 1;

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      INSTAGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `instagram-webhook-event-${event.id}-message-read-${messageReadRetryCount}`,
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
  event: InstagramWebhookEventJobPayload,
): Promise<InstagramWebhookEventResult> => {
  const attachmentDeadlineAtMs =
    Date.now() +
    INSTAGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS * 1000 -
    INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const connection = await findInstagramConnectionByUnipileAccountId(
    event.account_id,
  );

  if (!isDefined(connection)) {
    return { handled: false, reason: 'Unknown Instagram account' };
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
      const { isMessageMissing, ...result } = await handleInstagramMessageRead({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        receipt: event.payload,
        deadlineAtMs: attachmentDeadlineAtMs,
      });

      // A receipt can beat the import of the message it is about
      const retryDelayMs =
        INSTAGRAM_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS[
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

export const instagramHandleWebhookEventHandler = async (
  event: InstagramWebhookEventJobPayload,
): Promise<InstagramWebhookEventResult> => {
  try {
    const result = await handleWebhookEvent(event);

    if (!result.handled) {
      console.log(
        `[instagram] event ${event.id} (${event.type}) not handled: ${result.reason}`,
      );
    }

    return result;
  } catch (error) {
    const rateLimitRetryCount = event.rateLimitRetryCount ?? 0;

    // Queue retries all fire within seconds, before the limit resets
    if (
      error instanceof UnipileRateLimitError &&
      rateLimitRetryCount < INSTAGRAM_WEBHOOK_RATE_LIMIT_RETRY_LIMIT
    ) {
      await enqueueJobs({
        logicFunctionUniversalIdentifier:
          INSTAGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
        jobs: [
          {
            jobId: `instagram-webhook-event-${event.id}-rate-limit-${rateLimitRetryCount + 1}`,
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
    if (isTransientInstagramError(error)) {
      throw new RetryableLogicFunctionError(
        error instanceof Error ? error.message : String(error),
      );
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-handle-webhook-event',
  description:
    'Imports new and edited Instagram messages into the connection message channel, soft-deletes the ones deleted in Instagram, emits the Message Received and Message Read workflow triggers, flags connections signed out of Instagram and imports the history again once Instagram has handed it over.',
  timeoutSeconds: INSTAGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  // Without it, an event enqueued again after a rate limit gets the enqueueJobs default of no retry
  retryLimit: 3,
  handler: instagramHandleWebhookEventHandler,
});
