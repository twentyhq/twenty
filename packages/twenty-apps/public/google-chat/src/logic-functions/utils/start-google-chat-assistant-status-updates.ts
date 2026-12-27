import { listConversationMessages } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS } from 'src/logic-functions/constants/google-chat-assistant-status-poll-interval-ms';
import { GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-assistant-status-write-timeout-ms';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { buildGoogleChatAssistantStatusText } from 'src/logic-functions/utils/build-google-chat-assistant-status-text';
import { takeGoogleChatStreamStopRequest } from 'src/logic-functions/utils/take-google-chat-stream-stop-request';
import { updateGoogleChatMessage } from 'src/logic-functions/utils/update-google-chat-message';
import { updateGoogleChatStreamProgress } from 'src/logic-functions/utils/update-google-chat-stream-progress';

export const startGoogleChatAssistantStatusUpdates = ({
  reply: { accessToken, placeholderMessageName, streamMessage },
  requestId,
  onStopRequested,
}: {
  reply: GoogleChatReply;
  requestId: string;
  onStopRequested: () => void;
}): (() => Promise<void>) => {
  if (!isDefined(streamMessage) && !isDefined(placeholderMessageName)) {
    return async () => undefined;
  }

  const writeStatus = async (statusText: string) => {
    const deadlineAtMs =
      Date.now() + GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS;

    if (isDefined(streamMessage)) {
      const { chunkToken } = await updateGoogleChatStreamProgress({
        accessToken,
        streamMessage,
        progressText: statusText,
        deadlineAtMs,
      });

      streamMessage.chunkToken = chunkToken;

      return;
    }

    if (isDefined(placeholderMessageName)) {
      await updateGoogleChatMessage({
        accessToken,
        messageName: placeholderMessageName,
        text: `_${statusText}_`,
        deadlineAtMs,
      });
    }
  };

  let isStopped = false;
  let lastStatusText: string | undefined;
  let pendingWrite: Promise<void> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const readStatusText = async () => {
    const { streamCatchup } = await listConversationMessages({
      agentUniversalIdentifier:
        GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER,
      threadKey: requestId,
    });

    return buildGoogleChatAssistantStatusText(streamCatchup.chunks);
  };

  const isStopRequested = async () =>
    isDefined(streamMessage) &&
    (await takeGoogleChatStreamStopRequest(streamMessage.name).catch(
      () => false,
    ));

  const refresh = async () => {
    if (await isStopRequested()) {
      onStopRequested();

      return;
    }

    let statusText: string | undefined;

    try {
      statusText = await readStatusText();
    } catch (error) {
      console.warn('[google-chat] could not read the agent progress', error);

      return;
    }

    if (!isStopped && isDefined(statusText) && statusText !== lastStatusText) {
      lastStatusText = statusText;
      pendingWrite = writeStatus(statusText).catch((error: unknown) =>
        console.warn('[google-chat] could not update the status', error),
      );
      await pendingWrite;
    }

    scheduleRefresh();
  };

  const scheduleRefresh = () => {
    if (!isStopped) {
      timer = setTimeout(
        refresh,
        GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS,
      );
    }
  };

  scheduleRefresh();

  // A status write still in flight could land after the answer and replace it
  return async () => {
    isStopped = true;
    clearTimeout(timer);
    await pendingWrite;
  };
};
