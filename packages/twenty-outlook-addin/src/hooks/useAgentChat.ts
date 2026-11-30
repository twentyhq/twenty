import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type AgentChatSubscriptionEvent,
  type ExtendedUIMessage,
  type ToolCallApprovalResponse,
  isAgentChatTurnEndEvent,
} from 'twenty-shared/ai';
import { type UIMessageChunk } from 'ai';

import { AGENT_CHAT_MODEL_ID } from '../constants/AGENT_CHAT_MODEL_ID';
import { FIRST_EVENT_TIMEOUT_MS } from '../constants/FIRST_EVENT_TIMEOUT_MS';
import { type AgentChatStatus } from '../types/AgentChatStatus';
import { answerToolCall } from '../utils/agent-chat/answerToolCall';
import { createChatThread } from '../utils/agent-chat/createChatThread';
import { createLiveMessageStream } from '../utils/agent-chat/createLiveMessageStream';
import { fetchChatMessages } from '../utils/agent-chat/fetchChatMessages';
import { getAgentChatEventErrorMessage } from '../utils/agent-chat/getAgentChatEventErrorMessage';
import { getDisplayedMessages } from '../utils/agent-chat/getDisplayedMessages';
import { sendChatMessage } from '../utils/agent-chat/sendChatMessage';
import { subscribeToAgentChatEvents } from '../utils/agent-chat/subscribeToAgentChatEvents';
import { buildOutlookContextBlock } from '../utils/email/buildOutlookContextBlock';
import { readOpenEmail } from '../utils/email/readOpenEmail';
import { getErrorMessage } from '../utils/getErrorMessage';
import { requireFreshSession } from '../utils/requireFreshSession';

type LiveMessageStream = ReturnType<typeof createLiveMessageStream>;

export const useAgentChat = () => {
  const [savedMessages, setSavedMessages] = useState<ExtendedUIMessage[]>([]);
  const [pendingUserMessage, setPendingUserMessage] =
    useState<ExtendedUIMessage | null>(null);
  const [liveMessage, setLiveMessage] = useState<ExtendedUIMessage | null>(
    null,
  );
  const [status, setStatus] = useState<AgentChatStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadIdRef = useRef<string | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const liveStreamRef = useRef<LiveMessageStream | null>(null);
  const contextEmailIdRef = useRef<string | null>(null);

  const refreshSavedMessages = useCallback(async () => {
    const threadId = threadIdRef.current;

    if (threadId === null) {
      return;
    }

    const messages = await fetchChatMessages(threadId);

    if (threadIdRef.current === threadId) {
      setSavedMessages(messages);
    }
  }, []);

  const endTurn = useCallback(async () => {
    liveStreamRef.current?.close();
    liveStreamRef.current = null;

    try {
      await refreshSavedMessages();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }

    setLiveMessage(null);
    setPendingUserMessage(null);
    setStatus('idle');
  }, [refreshSavedMessages]);

  const handleEvent = useCallback(
    (event: AgentChatSubscriptionEvent) => {
      const eventErrorMessage = getAgentChatEventErrorMessage(event);

      if (eventErrorMessage !== null) {
        setErrorMessage(eventErrorMessage);
      }

      if (event.type === 'stream-chunk') {
        if (liveStreamRef.current === null) {
          liveStreamRef.current = createLiveMessageStream(setLiveMessage);
          setStatus('replying');
        }

        liveStreamRef.current.write(event.chunk as UIMessageChunk);

        return;
      }

      if (isAgentChatTurnEndEvent(event)) {
        void endTurn();

        return;
      }

      if (
        event.type === 'message-persisted' ||
        event.type === 'message-added' ||
        event.type === 'tool-call-resolved' ||
        event.type === 'queue-updated'
      ) {
        void refreshSavedMessages().catch(() => {});
      }
    },
    [endTurn, refreshSavedMessages],
  );

  // Subscribing before the first message is sent, so its first chunks are not missed
  const startThread = useCallback(async (): Promise<string> => {
    const [threadId, session] = await Promise.all([
      createChatThread(),
      requireFreshSession(),
    ]);

    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, FIRST_EVENT_TIMEOUT_MS);
      let isSubscribed = false;

      unsubscribeRef.current = subscribeToAgentChatEvents({
        issuer: session.issuer,
        threadId,
        onEvent: (event) => {
          if (!isSubscribed) {
            isSubscribed = true;
            clearTimeout(timeout);
            resolve();
          }

          handleEvent(event);
        },
        onError: setErrorMessage,
      });
    });

    threadIdRef.current = threadId;

    return threadId;
  }, [handleEvent]);

  const sendMessage = useCallback(
    async (text: string, modelId: string = AGENT_CHAT_MODEL_ID) => {
      const trimmedText = text.trim();

      if (trimmedText === '' || status !== 'idle') {
        return;
      }

      const messageId = crypto.randomUUID();

      setStatus('sending');
      setErrorMessage(null);
      setPendingUserMessage({
        id: messageId,
        role: 'user',
        parts: [{ type: 'text', text: trimmedText }],
      });

      try {
        const threadId = threadIdRef.current ?? (await startThread());
        const openEmail = await readOpenEmail();
        const isNewEmailContext =
          openEmail !== null && openEmail.id !== contextEmailIdRef.current;

        await sendChatMessage({
          threadId,
          messageId,
          modelId,
          text: isNewEmailContext
            ? `${buildOutlookContextBlock(openEmail)}\n\n${trimmedText}`
            : trimmedText,
        });

        if (isNewEmailContext) {
          contextEmailIdRef.current = openEmail.id;
        }

        setStatus((currentStatus) =>
          currentStatus === 'sending' ? 'replying' : currentStatus,
        );
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
        setPendingUserMessage(null);
        setStatus('idle');
      }
    },
    [startThread, status],
  );

  const answerApproval = useCallback(
    async (toolCallId: string, response: ToolCallApprovalResponse) => {
      const threadId = threadIdRef.current;

      if (threadId === null || status !== 'idle') {
        return;
      }

      setStatus('sending');
      setErrorMessage(null);

      try {
        const streamId = await answerToolCall({
          threadId,
          toolCallId,
          response,
          modelId: AGENT_CHAT_MODEL_ID,
        });

        await refreshSavedMessages();
        setStatus(streamId === null ? 'idle' : 'replying');
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
        setStatus('idle');
      }
    },
    [refreshSavedMessages, status],
  );

  const startNewChat = useCallback(() => {
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
    liveStreamRef.current?.close();
    liveStreamRef.current = null;
    threadIdRef.current = null;
    contextEmailIdRef.current = null;
    setSavedMessages([]);
    setPendingUserMessage(null);
    setLiveMessage(null);
    setStatus('idle');
    setErrorMessage(null);
  }, []);

  useEffect(
    () => () => {
      unsubscribeRef.current?.();
      liveStreamRef.current?.close();
    },
    [],
  );

  return {
    messages: getDisplayedMessages({
      savedMessages,
      pendingUserMessage,
      liveMessage,
    }),
    liveMessageId: liveMessage?.id ?? null,
    status,
    errorMessage,
    sendMessage,
    answerApproval,
    startNewChat,
  };
};

export type AgentChat = ReturnType<typeof useAgentChat>;
