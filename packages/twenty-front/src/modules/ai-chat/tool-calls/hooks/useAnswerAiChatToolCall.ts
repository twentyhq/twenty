import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { refetchAiChatThreadMessages } from '@/ai-chat/utils/refetchAiChatThreadMessages';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatErrorCode } from '@/ai-chat/utils/aiChatErrorCode';
import { findToolPart } from '@/ai-chat/tool-calls/utils/findToolPart';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { endAiChatReplyStatus } from '@/ai-chat/utils/endAiChatReplyStatus';
import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { getAiChatReplyStatusUnlessStreaming } from '@/ai-chat/utils/getAiChatReplyStatusUnlessStreaming';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { isAiChatCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatCreditsExhaustedError';
import { markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted } from '@/ai-chat/usage/utils/markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted';
import { toAiChatError } from '@/ai-chat/utils/toAiChatError';
import { updateToolPartOutput } from '@/ai-chat/tool-calls/utils/updateToolPartOutput';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { markWorkspaceCreditsExhausted } from '@/workspace/utils/updateWorkspaceResourceCreditCap';
import { useToast } from 'twenty-ui/components/feedback';
import { AnswerToolCallDocument } from '~/generated/graphql';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

export const useAnswerAiChatToolCall = () => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();
  const { enqueueToast } = useToast();
  const { threadId: aiChatThreadId } = useAiChatInstanceOrThrow();

  const answerAiChatToolCall = useCallback(
    async ({
      toolCallId,
      response,
      optimisticToolOutput,
      threadId = aiChatThreadId,
    }: {
      toolCallId: string;
      response: Record<string, unknown>;
      optimisticToolOutput?: unknown;
      threadId?: string | null;
    }): Promise<boolean> => {
      if (!isDefined(threadId)) {
        return false;
      }

      const messagesAtom = aiChatThreadDisplayedMessagesFamilyState.atomFamily({
        threadId,
      });
      const errorAtom = aiChatThreadReplyErrorFamilyState.atomFamily({
        threadId,
      });
      const replyStatusAtom = aiChatThreadReplyStatusFamilyState.atomFamily({
        threadId,
      });

      const previousToolOutput = findToolPart({
        messages: store.get(messagesAtom),
        toolCallId,
      })?.output;

      if (isDefined(optimisticToolOutput)) {
        store.set(messagesAtom, (messages) =>
          updateToolPartOutput({
            messages,
            toolCallId,
            output: optimisticToolOutput,
          }),
        );
      }

      store.set(errorAtom, null);
      store.set(
        replyStatusAtom,
        getAiChatReplyStatusUnlessStreaming('awaiting-first-chunk'),
      );

      try {
        const { data } = await apolloCoreClient.mutate({
          mutation: AnswerToolCallDocument,
          variables: {
            input: {
              threadId,
              toolCallId,
              response,
              modelId: getAiChatModelIdForRequest(store),
            },
          },
        });
        const streamId = data?.answerToolCall.streamId;

        if (!isDefined(streamId)) {
          store.set(
            replyStatusAtom,
            endAiChatReplyStatus('awaiting-first-chunk'),
          );
        } else {
          markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted({
            store,
            threadId,
          });
        }

        refetchAiChatThreadMessages(threadId);

        return true;
      } catch (error) {
        store.set(
          replyStatusAtom,
          endAiChatReplyStatus('awaiting-first-chunk'),
        );

        if (isAiChatCreditsExhaustedError(error)) {
          store.set(currentWorkspaceState.atom, markWorkspaceCreditsExhausted);
          store.set(errorAtom, toAiChatError(error));
        }

        if (
          isGraphqlErrorOfType(error, AiChatErrorCode.TOOL_CALL_NOT_PENDING)
        ) {
          refetchAiChatThreadMessages(threadId);
        } else if (isDefined(optimisticToolOutput)) {
          store.set(messagesAtom, (messages) =>
            updateToolPartOutput({
              messages,
              toolCallId,
              output: previousToolOutput,
            }),
          );
        }

        enqueueToast(getToastOptionsFromError({ error }));

        return false;
      }
    },
    [apolloCoreClient, store, enqueueToast, aiChatThreadId],
  );

  return { answerAiChatToolCall };
};
