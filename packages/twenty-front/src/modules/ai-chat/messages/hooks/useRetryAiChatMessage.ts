import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAiChatTurnSenderRequestContext } from '@/ai-chat/hooks/useAiChatTurnSenderRequestContext';
import { refetchAiChatThreadMessages } from '@/ai-chat/utils/refetchAiChatThreadMessages';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { endAiChatReplyStatus } from '@/ai-chat/utils/endAiChatReplyStatus';
import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { getAiChatReplyStatusUnlessStreaming } from '@/ai-chat/utils/getAiChatReplyStatusUnlessStreaming';
import { isAiChatCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatCreditsExhaustedError';
import { markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted } from '@/ai-chat/usage/utils/markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { markWorkspaceCreditsExhausted } from '@/workspace/utils/updateWorkspaceResourceCreditCap';
import { RetryChatMessageDocument } from '~/generated-metadata/graphql';

export const useRetryAiChatMessage = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { threadId } = useAiChatInstanceOrThrow();
  const { getAiChatTurnSenderRequestContext } =
    useAiChatTurnSenderRequestContext();

  const retryChatMessage = useCallback(async () => {
    const errorAtom = aiChatThreadReplyErrorFamilyState.atomFamily({
      threadId,
    });
    const replyStatusAtom = aiChatThreadReplyStatusFamilyState.atomFamily({
      threadId,
    });
    const previousError = store.get(errorAtom);

    store.set(errorAtom, null);
    store.set(
      replyStatusAtom,
      getAiChatReplyStatusUnlessStreaming('awaiting-first-chunk'),
    );

    try {
      const messages = store.get(
        aiChatThreadDisplayedMessagesFamilyState.atomFamily({ threadId }),
      );
      const context = await getAiChatTurnSenderRequestContext({
        messages,
        turnId: messages.findLast((message) =>
          isDefined(message.metadata?.turnId),
        )?.metadata?.turnId,
      });

      await apolloClient.mutate({
        mutation: RetryChatMessageDocument,
        variables: { threadId, modelId: getAiChatModelIdForRequest(store) },
        context,
      });

      markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted({
        store,
        threadId,
      });

      refetchAiChatThreadMessages(threadId);
    } catch (retryError) {
      store.set(replyStatusAtom, endAiChatReplyStatus('awaiting-first-chunk'));
      store.set(
        errorAtom,
        retryError instanceof Error ? retryError : previousError,
      );

      if (isAiChatCreditsExhaustedError(retryError)) {
        store.set(currentWorkspaceState.atom, markWorkspaceCreditsExhausted);
      }
    }
  }, [apolloClient, store, threadId, getAiChatTurnSenderRequestContext]);

  return { retryChatMessage };
};
