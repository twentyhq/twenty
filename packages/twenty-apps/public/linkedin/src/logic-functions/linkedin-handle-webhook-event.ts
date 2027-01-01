import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  listMessageChannels,
  reportConnectionAuthFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-attachment-deadline-margin-milliseconds.constant';
import { LINKEDIN_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS } from 'src/constants/linkedin-handle-webhook-event-timeout-seconds.constant';
import { LINKEDIN_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { LINKEDIN_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS } from 'src/constants/linkedin-message-read-retry.constant';
import { LINKEDIN_WEBHOOK_RATE_LIMIT_RETRY_LIMIT } from 'src/constants/linkedin-webhook-rate-limit-retry-limit.constant';
import { type LinkedinWebhookEventJobPayload } from 'src/logic-functions/types/linkedin-webhook-event-job-payload.type';
import { type LinkedinWebhookEventResult } from 'src/logic-functions/types/linkedin-webhook-event-result.type';
import { createLinkedinCounterpartResolver } from 'src/logic-functions/utils/create-linkedin-counterpart-resolver.util';
import { findLinkedinConnectionByUnipileAccountId } from 'src/logic-functions/utils/find-linkedin-connection-by-unipile-account-id.util';
import { getLinkedinChatCounterparts } from 'src/logic-functions/utils/get-linkedin-chat-counterparts.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { handleLinkedinMessageRead } from 'src/logic-functions/utils/handle-linkedin-message-read.util';
import { handleLinkedinNewConnection } from 'src/logic-functions/utils/handle-linkedin-new-connection.util';
import { ingestLinkedinMessages } from 'src/logic-functions/utils/ingest-linkedin-messages.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';
import { isTransientLinkedinError } from 'src/logic-functions/utils/is-transient-linkedin-error.util';
import { softDeleteLinkedinMessage } from 'src/logic-functions/utils/soft-delete-linkedin-message.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';
import { getUnipileMessageIfExists } from 'src/unipile/utils/get-unipile-message-if-exists.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

const ingestUnipileMessage = async ({
  connectedAccountId,
  unipileAccountId,
  message,
  attachmentDeadlineAtMs,
  shouldEmitMessageReceivedEvents,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  message: UnipileMessage;
  attachmentDeadlineAtMs: number;
  shouldEmitMessageReceivedEvents: boolean;
}): Promise<LinkedinWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getLinkedinSettings(connectedAccountId);

  if (!isLinkedinChatSelected({ settings, chatId: message.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const chat = await getUnipileChat({
    accountId: unipileAccountId,
    chatId: message.chat_id,
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  const chatCounterparts = getLinkedinChatCounterparts(chat);
  const counterparts =
    message.is_sender ||
    !isDefined(message.sender) ||
    chatCounterparts.some((user) => user.id === message.sender?.id)
      ? chatCounterparts
      : [...chatCounterparts, message.sender];

  const { ingestedMessageCount } = await ingestLinkedinMessages({
    unipileAccountId,
    attachmentDeadlineAtMs,
    channel,
    settings,
    chat,
    counterparts,
    resolveCounterpart: createLinkedinCounterpartResolver(unipileAccountId, {
      dailyLookupLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
      deadlineAtMs: attachmentDeadlineAtMs,
    }),
    messages: [message],
    shouldEmitMessageReceivedEvents,
  });

  if (ingestedMessageCount === 0) {
    return {
      handled: false,
      reason: 'Message carries no content or nobody in it is in Twenty',
    };
  }

  return { handled: true };
};

const retryMessageReadLater = async ({
  event,
  delayMs,
}: {
  event: LinkedinWebhookEventJobPayload;
  delayMs: number;
}): Promise<LinkedinWebhookEventResult> => {
  const messageReadRetryCount = (event.messageReadRetryCount ?? 0) + 1;

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      LINKEDIN_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `linkedin-webhook-event-${event.id}-message-read-${messageReadRetryCount}`,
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
}): Promise<LinkedinWebhookEventResult> => {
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
    shouldEmitMessageReceivedEvents: false,
  });

  return { handled, reason };
};

const handleDeletedMessage = async ({
  connectedAccountId,
  message,
}: {
  connectedAccountId: string;
  message: Pick<UnipileMessage, 'id'>;
}): Promise<LinkedinWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const isDeleted = await softDeleteLinkedinMessage({
    messageChannelId: channel.id,
    messageExternalId: message.id,
  });

  return isDeleted
    ? { handled: true }
    : { handled: false, reason: 'Message is not in Twenty' };
};

const handleWebhookEvent = async (
  event: LinkedinWebhookEventJobPayload,
): Promise<LinkedinWebhookEventResult> => {
  const attachmentDeadlineAtMs =
    Date.now() +
    LINKEDIN_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS * 1000 -
    LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const connection = await findLinkedinConnectionByUnipileAccountId(
    event.account_id,
  );

  if (!isDefined(connection)) {
    return { handled: false, reason: 'Unknown LinkedIn account' };
  }

  // Unipile also sends types the union does not list; they reach `default`.
  const eventType: string = event.type;

  switch (event.type) {
    case 'message.new':
      return ingestUnipileMessage({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        message: event.payload,
        attachmentDeadlineAtMs,
        shouldEmitMessageReceivedEvents: true,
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
      const { isMessageMissing, ...result } = await handleLinkedinMessageRead({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        receipt: event.payload,
        deadlineAtMs: attachmentDeadlineAtMs,
      });

      // A receipt can beat the import of the message it is about
      const retryDelayMs =
        LINKEDIN_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS[
          event.messageReadRetryCount ?? 0
        ];

      return isMessageMissing && isDefined(retryDelayMs)
        ? retryMessageReadLater({ event, delayMs: retryDelayMs })
        : result;
    }
    case 'relation.new':
      return handleLinkedinNewConnection({
        connectedAccountId: connection.id,
        unipileAccountId: event.account_id,
        relation: event.payload,
        receivedAt: event.created_at,
        deadlineAtMs: attachmentDeadlineAtMs,
      });
    case 'account.status.disconnected':
      await reportConnectionAuthFailure({
        connectionId: connection.id,
        reason: event.type,
      });

      return { handled: true };
    // authFailedAt only clears on reconnect; check-connection already reports this as interrupted
    case 'account.status.errored':
      return { handled: false, reason: 'Transient account error' };
    default:
      return { handled: false, reason: `Unhandled event ${eventType}` };
  }
};

export const linkedinHandleWebhookEventHandler = async (
  event: LinkedinWebhookEventJobPayload,
): Promise<LinkedinWebhookEventResult> => {
  try {
    return await handleWebhookEvent(event);
  } catch (error) {
    const rateLimitRetryCount = event.rateLimitRetryCount ?? 0;

    // Queue retries all fire within seconds, before the limit resets
    if (
      error instanceof UnipileRateLimitError &&
      rateLimitRetryCount < LINKEDIN_WEBHOOK_RATE_LIMIT_RETRY_LIMIT
    ) {
      await enqueueJobs({
        logicFunctionUniversalIdentifier:
          LINKEDIN_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
        jobs: [
          {
            jobId: `linkedin-webhook-event-${event.id}-rate-limit-${rateLimitRetryCount + 1}`,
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
    if (isTransientLinkedinError(error)) {
      throw new RetryableLogicFunctionError(
        error instanceof Error ? error.message : String(error),
      );
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_HANDLE_WEBHOOK_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-handle-webhook-event',
  description:
    'Imports new and edited LinkedIn messages into the connection message channel, soft-deletes the ones deleted in LinkedIn, emits the new connection and message read events, and flags connections LinkedIn signed out.',
  timeoutSeconds: LINKEDIN_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS,
  // Without it, an event enqueued again after a rate limit gets the enqueueJobs default of no retry
  retryLimit: 3,
  handler: linkedinHandleWebhookEventHandler,
});
