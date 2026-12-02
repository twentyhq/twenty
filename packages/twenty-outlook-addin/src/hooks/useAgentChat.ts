import { isNonEmptyString } from '@sniptt/guards';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type AgentChatSubscriptionEvent,
  type ExtendedUIMessage,
  isAgentChatTurnEndEvent,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_MODEL_ID } from '../constants/AGENT_CHAT_MODEL_ID';
import { FIRST_EVENT_TIMEOUT_MS } from '../constants/FIRST_EVENT_TIMEOUT_MS';
import { type AgentChatStatus } from '../types/AgentChatStatus';
import { type OpenedInboxThread } from '../types/OpenedInboxThread';
import { type PendingToolCallResponse } from '../types/PendingToolCallResponse';
import { answerToolCall } from '../utils/agent-chat/answerToolCall';
import { createChatThread } from '../utils/agent-chat/createChatThread';
import { createLiveMessageStream } from '../utils/agent-chat/createLiveMessageStream';
import { fetchChatMessages } from '../utils/agent-chat/fetchChatMessages';
import { getAgentChatEventErrorMessage } from '../utils/agent-chat/getAgentChatEventErrorMessage';
import { getDisplayedMessages } from '../utils/agent-chat/getDisplayedMessages';
import { isUIMessageChunk } from '../utils/agent-chat/isUIMessageChunk';
import { sendChatMessage } from '../utils/agent-chat/sendChatMessage';
import { subscribeToAgentChatEvents } from '../utils/agent-chat/subscribeToAgentChatEvents';
import { buildOutlookContextBlock } from '../utils/email/buildOutlookContextBlock';
import { readOpenEmail } from '../utils/email/readOpenEmail';
import { getErrorMessage } from '../utils/getErrorMessage';
import { requireFreshSession } from '../utils/requireFreshSession';
import { rememberAddinChat } from '../utils/agent-chat/addinChatStore';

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
  const [openedInboxThread, setOpenedInboxThread] =
    useState<OpenedInboxThread | null>(null);
  // A reopened conversation keeps its own subject until the person adds the open email
  const [isEmailContextPaused, setIsEmailContextPaused] = useState(false);
  const isEmailContextPausedRef = useRef(false);
  const refreshSequenceRef = useRef(0);
  const chatGenerationRef = useRef(0);

  // Several events can each start a fetch; only the latest one may replace the conversation
  const refreshSavedMessages = useCallback(async () => {
    const threadId = threadIdRef.current;

    if (!isDefined(threadId)) {
      return;
    }

    refreshSequenceRef.current += 1;
    const sequence = refreshSequenceRef.current;
    const messages = await fetchChatMessages(threadId);

    if (
      sequence === refreshSequenceRef.current &&
      threadIdRef.current === threadId
    ) {
      setSavedMessages(messages);
    }
  }, []);

  const reportError = useCallback((error: unknown) => {
    setErrorMessage(getErrorMessage(error));
  }, []);

  // The saved messages stay the source of truth, so a broken live stream recovers from them
  const recoverFromStreamFailure = useCallback(
    (error: unknown) => {
      reportError(error);
      void refreshSavedMessages().catch(reportError);
    },
    [refreshSavedMessages, reportError],
  );

  const endTurn = useCallback(async () => {
    liveStreamRef.current?.close();
    liveStreamRef.current = null;

    const chatGeneration = chatGenerationRef.current;
    let refreshError: unknown = null;

    try {
      await refreshSavedMessages();
    } catch (error) {
      refreshError = error;
    }

    // Another conversation may have been opened while this one was refreshing
    if (chatGeneration !== chatGenerationRef.current) {
      return;
    }

    if (isDefined(refreshError)) {
      // The optimistic messages stay until a refresh can replace them
      setErrorMessage(getErrorMessage(refreshError));
    } else {
      setLiveMessage(null);
      setPendingUserMessage(null);
    }

    setStatus('idle');
  }, [refreshSavedMessages]);

  const handleEvent = useCallback(
    (event: AgentChatSubscriptionEvent) => {
      const eventErrorMessage = getAgentChatEventErrorMessage(event);

      if (isDefined(eventErrorMessage)) {
        setErrorMessage(eventErrorMessage);
      }

      if (event.type === 'stream-chunk') {
        if (!isUIMessageChunk(event.chunk)) {
          return;
        }

        if (!isDefined(liveStreamRef.current)) {
          liveStreamRef.current = createLiveMessageStream({
            onMessage: setLiveMessage,
            onError: recoverFromStreamFailure,
          });
          setStatus('replying');
        }

        liveStreamRef.current.write(event.chunk);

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
        void refreshSavedMessages().catch(reportError);
      }
    },
    [endTurn, recoverFromStreamFailure, refreshSavedMessages, reportError],
  );

  const handleSubscriptionFailure = useCallback(
    (message: string) => {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      setErrorMessage(message);
      void endTurn();
    },
    [endTurn],
  );

  const subscribeToThread = useCallback(
    async ({
      threadId,
      chatGeneration,
    }: {
      threadId: string;
      chatGeneration: number;
    }) => {
      const session = await requireFreshSession();

      // Installing it after a switch would feed this thread's events into the newly opened chat
      if (chatGeneration !== chatGenerationRef.current) {
        return;
      }

      await new Promise<void>((resolve, reject) => {
        let isSettled = false;
        const settle = () => {
          isSettled = true;
          clearTimeout(timeout);
        };
        const markReady = () => {
          if (!isSettled) {
            settle();
            resolve();
          }
        };
        // The connected signal normally comes first; the timeout only covers proxies that hold it back
        const timeout = setTimeout(markReady, FIRST_EVENT_TIMEOUT_MS);

        unsubscribeRef.current = subscribeToAgentChatEvents({
          issuer: session.issuer,
          threadId,
          onConnected: markReady,
          onEvent: (event) => {
            markReady();
            handleEvent(event);
          },
          onError: (message) => {
            if (isSettled) {
              handleSubscriptionFailure(message);

              return;
            }

            settle();
            unsubscribeRef.current?.();
            unsubscribeRef.current = null;
            reject(new Error(message));
          },
        });
      });
    },
    [handleEvent, handleSubscriptionFailure],
  );

  const ensureSubscribedThread = useCallback(async (): Promise<string> => {
    const chatGeneration = chatGenerationRef.current;
    const threadId = threadIdRef.current ?? (await createChatThread());

    // Returned without being stored or subscribed: a conversation opened meanwhile keeps its own thread
    if (chatGeneration !== chatGenerationRef.current) {
      return threadId;
    }

    threadIdRef.current = threadId;

    if (!isDefined(unsubscribeRef.current)) {
      await subscribeToThread({ threadId, chatGeneration });
    }

    return threadId;
  }, [subscribeToThread]);

  const sendMessage = useCallback(
    async ({
      text,
      modelId = AGENT_CHAT_MODEL_ID,
    }: {
      text: string;
      modelId?: string;
    }): Promise<boolean> => {
      const trimmedText = text.trim();

      if (!isNonEmptyString(trimmedText) || status !== 'idle') {
        return false;
      }

      const messageId = crypto.randomUUID();
      const chatGeneration = chatGenerationRef.current;

      setStatus('sending');
      setErrorMessage(null);
      setPendingUserMessage({
        id: messageId,
        role: 'user',
        parts: [{ type: 'text', text: trimmedText }],
      });

      try {
        // Read before any wait: a pinned pane may move to another email meanwhile
        const openEmail = isEmailContextPausedRef.current
          ? null
          : await readOpenEmail();
        const isNewThread = !isDefined(threadIdRef.current);

        // The person may have opened another conversation while Outlook was read
        if (chatGeneration !== chatGenerationRef.current) {
          return false;
        }

        const threadId = await ensureSubscribedThread();

        if (chatGeneration !== chatGenerationRef.current) {
          return false;
        }

        if (isNewThread) {
          rememberAddinChat({
            issuer: (await requireFreshSession()).issuer,
            chat: {
              threadId,
              subject: openEmail?.subject ?? null,
            },
          });
        }
        const isNewEmailContext =
          isDefined(openEmail) && openEmail.id !== contextEmailIdRef.current;
        const contextBlock = isNewEmailContext
          ? buildOutlookContextBlock(openEmail)
          : null;

        const { queued, streamId } = await sendChatMessage({
          threadId,
          messageId,
          modelId,
          text: isDefined(contextBlock)
            ? `${contextBlock}\n\n${trimmedText}`
            : trimmedText,
        });

        if (chatGeneration !== chatGenerationRef.current) {
          return true;
        }

        // Without a body the context is sent again next turn, giving Outlook another chance to read it
        if (isNewEmailContext && isDefined(openEmail.bodyExcerpt)) {
          contextEmailIdRef.current = openEmail.id;
        }

        setStatus((currentStatus) => {
          if (currentStatus !== 'sending') {
            return currentStatus;
          }

          return queued || isDefined(streamId) ? 'replying' : 'idle';
        });

        return true;
      } catch (error) {
        if (chatGeneration !== chatGenerationRef.current) {
          return false;
        }

        setErrorMessage(getErrorMessage(error));
        setPendingUserMessage(null);
        setStatus('idle');

        return false;
      }
    },
    [ensureSubscribedThread, status],
  );

  const answerPendingToolCall = useCallback(
    async ({
      toolCallId,
      response,
    }: {
      toolCallId: string;
      response: PendingToolCallResponse;
    }) => {
      const threadId = threadIdRef.current;

      if (!isDefined(threadId) || status !== 'idle') {
        return;
      }

      const chatGeneration = chatGenerationRef.current;

      setStatus('sending');
      setErrorMessage(null);

      try {
        await ensureSubscribedThread();

        const streamId = await answerToolCall({
          threadId,
          toolCallId,
          response,
          modelId: AGENT_CHAT_MODEL_ID,
        });

        await refreshSavedMessages();

        if (chatGeneration !== chatGenerationRef.current) {
          return;
        }

        // A fast reply may already have ended its turn while this was refreshing
        setStatus((currentStatus) => {
          if (currentStatus !== 'sending') {
            return currentStatus;
          }

          return !isDefined(streamId) ? 'idle' : 'replying';
        });
      } catch (error) {
        if (chatGeneration !== chatGenerationRef.current) {
          return;
        }

        setErrorMessage(getErrorMessage(error));
        setStatus('idle');
      }
    },
    [ensureSubscribedThread, refreshSavedMessages, status],
  );

  const closeConnections = useCallback(() => {
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
    liveStreamRef.current?.close();
    liveStreamRef.current = null;
  }, []);

  const resetChat = useCallback(() => {
    chatGenerationRef.current += 1;
    closeConnections();
    threadIdRef.current = null;
    contextEmailIdRef.current = null;
    setOpenedInboxThread(null);
    isEmailContextPausedRef.current = false;
    setIsEmailContextPaused(false);
    setSavedMessages([]);
    setPendingUserMessage(null);
    setLiveMessage(null);
    setErrorMessage(null);
  }, [closeConnections]);

  const openConversation = useCallback(
    async (threadId: string, inboxThread: OpenedInboxThread | null = null) => {
      if (
        threadIdRef.current === threadId &&
        isDefined(unsubscribeRef.current)
      ) {
        return;
      }

      resetChat();
      threadIdRef.current = threadId;
      setOpenedInboxThread(inboxThread);
      isEmailContextPausedRef.current = true;
      setIsEmailContextPaused(true);
      setStatus('sending');

      const chatGeneration = chatGenerationRef.current;

      try {
        await ensureSubscribedThread();
        await refreshSavedMessages();
      } catch (error) {
        if (chatGeneration === chatGenerationRef.current) {
          setErrorMessage(getErrorMessage(error));
        }
      }

      if (chatGeneration === chatGenerationRef.current) {
        setStatus((currentStatus) =>
          currentStatus === 'sending' ? 'idle' : currentStatus,
        );
      }
    },
    [ensureSubscribedThread, refreshSavedMessages, resetChat],
  );

  const openInboxThread = useCallback(
    (inboxThread: OpenedInboxThread) =>
      openConversation(inboxThread.threadId, inboxThread),
    [openConversation],
  );

  const addOpenEmailContext = useCallback(() => {
    contextEmailIdRef.current = null;
    isEmailContextPausedRef.current = false;
    setIsEmailContextPaused(false);
  }, []);

  const startNewChat = useCallback(() => {
    resetChat();
    setStatus('idle');
  }, [resetChat]);

  useEffect(() => closeConnections, [closeConnections]);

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
    answerPendingToolCall,
    openedInboxThread,
    isEmailContextPaused,
    addOpenEmailContext,
    openConversation,
    openInboxThread,
    startNewChat,
  };
};

export type AgentChat = ReturnType<typeof useAgentChat>;
