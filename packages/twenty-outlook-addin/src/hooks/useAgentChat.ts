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
import { type InboxContext } from '../types/InboxContext';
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
import { buildInboxContext } from '../utils/inbox/buildInboxContext';
import { buildInboxContextBlock } from '../utils/inbox/buildInboxContextBlock';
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
  const [inboxContext, setInboxContext] = useState<InboxContext | null>(null);
  const inboxContextRef = useRef<InboxContext | null>(null);
  const isInboxContextSentRef = useRef(false);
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

    try {
      await refreshSavedMessages();
      setLiveMessage(null);
      setPendingUserMessage(null);
    } catch (error) {
      // The optimistic messages stay until a refresh can replace them
      setErrorMessage(getErrorMessage(error));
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
    async (threadId: string) => {
      const session = await requireFreshSession();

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
    const threadId = threadIdRef.current ?? (await createChatThread());

    threadIdRef.current = threadId;

    if (!isDefined(unsubscribeRef.current)) {
      await subscribeToThread(threadId);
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

      const conversationInboxContext = inboxContextRef.current;

      try {
        // Read before any wait: a pinned pane may move to another email meanwhile
        const openEmail =
          isDefined(conversationInboxContext) || isEmailContextPausedRef.current
            ? null
            : await readOpenEmail();
        const isNewThread = !isDefined(threadIdRef.current);
        const threadId = await ensureSubscribedThread();

        if (isNewThread) {
          rememberAddinChat({
            issuer: (await requireFreshSession()).issuer,
            chat: {
              threadId,
              subject:
                conversationInboxContext?.title ?? openEmail?.subject ?? null,
            },
          });
        }
        const isNewInboxContext =
          isDefined(conversationInboxContext) && !isInboxContextSentRef.current;
        const isNewEmailContext =
          isDefined(openEmail) && openEmail.id !== contextEmailIdRef.current;

        let contextBlock: string | null = null;

        if (isNewInboxContext) {
          contextBlock = buildInboxContextBlock(conversationInboxContext);
        } else if (isNewEmailContext) {
          contextBlock = buildOutlookContextBlock(openEmail);
        }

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

        if (isNewInboxContext) {
          isInboxContextSentRef.current = true;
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
    inboxContextRef.current = null;
    isInboxContextSentRef.current = false;
    setInboxContext(null);
    isEmailContextPausedRef.current = false;
    setIsEmailContextPaused(false);
    setSavedMessages([]);
    setPendingUserMessage(null);
    setLiveMessage(null);
    setErrorMessage(null);
  }, [closeConnections]);

  // The new conversation carries the Inbox item's latest messages instead of the open email
  const startInboxConversation = useCallback(
    async ({
      threadId,
      title,
      frontendUrl,
    }: {
      threadId: string;
      title: string | null;
      frontendUrl: string;
    }) => {
      resetChat();
      setStatus('sending');

      const chatGeneration = chatGenerationRef.current;

      // Shown at once so the intro matches the Inbox item while its messages load; sent only once complete
      setInboxContext(
        buildInboxContext({ threadId, title, frontendUrl, messages: [] }),
      );

      try {
        const context = buildInboxContext({
          threadId,
          title,
          frontendUrl,
          messages: await fetchChatMessages(threadId),
        });

        if (chatGeneration === chatGenerationRef.current) {
          inboxContextRef.current = context;
          setInboxContext(context);
        }
      } catch (error) {
        // Without its messages the conversation is not shown as an Inbox one, matching what the next send carries
        if (chatGeneration === chatGenerationRef.current) {
          setInboxContext(null);
          setErrorMessage(getErrorMessage(error));
        }
      }

      if (chatGeneration === chatGenerationRef.current) {
        setStatus((currentStatus) =>
          currentStatus === 'sending' ? 'idle' : currentStatus,
        );
      }
    },
    [resetChat],
  );

  const openConversation = useCallback(
    async (threadId: string) => {
      if (
        threadIdRef.current === threadId &&
        isDefined(unsubscribeRef.current)
      ) {
        return;
      }

      resetChat();
      threadIdRef.current = threadId;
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
    inboxContext,
    isEmailContextPaused,
    addOpenEmailContext,
    openConversation,
    startInboxConversation,
    startNewChat,
  };
};

export type AgentChat = ReturnType<typeof useAgentChat>;
