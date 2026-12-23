import { listConversationMessages } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS } from 'src/logic-functions/constants/google-chat-assistant-status-poll-interval-ms';
import { GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-assistant-status-write-timeout-ms';
import { buildGoogleChatAssistantStatusText } from 'src/logic-functions/utils/build-google-chat-assistant-status-text';
import { updateGoogleChatMessage } from 'src/logic-functions/utils/update-google-chat-message';

export const startGoogleChatAssistantStatusUpdates = ({
  accessToken,
  placeholderMessageName,
  requestId,
}: {
  accessToken: string;
  placeholderMessageName: string | undefined;
  requestId: string;
}): (() => Promise<void>) => {
  if (!isDefined(placeholderMessageName)) {
    return async () => undefined;
  }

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

  const refresh = async () => {
    let statusText: string | undefined;

    try {
      statusText = await readStatusText();
    } catch (error) {
      console.warn('[google-chat] could not read the agent progress', error);

      return;
    }

    if (!isStopped && isDefined(statusText) && statusText !== lastStatusText) {
      lastStatusText = statusText;
      pendingWrite = updateGoogleChatMessage({
        accessToken,
        messageName: placeholderMessageName,
        text: statusText,
        deadlineAtMs:
          Date.now() + GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS,
      }).catch((error: unknown) =>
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
