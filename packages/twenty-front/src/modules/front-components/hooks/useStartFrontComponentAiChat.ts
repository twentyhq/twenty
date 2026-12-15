import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { useApplyAiChatModelPreselection } from '@/ai-chat/composer/hooks/useApplyAiChatModelPreselection';
import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { useAdoptServerStartedAiChatThread } from '@/inbox/hooks/useAdoptServerStartedAiChatThread';
import { type AiChatModelPreselection } from '@/ai-chat/types/AiChatModelPreselection';
import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { useFrontComponentApplicationTokenPair } from '@/front-components/hooks/useFrontComponentApplicationTokenPair';
import { SendChatMessageDocument } from '~/generated-metadata/graphql';

export const useStartFrontComponentAiChat = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { loadFrontComponentApplicationTokenPair } =
    useFrontComponentApplicationTokenPair();
  const { applyAiChatModelPreselection } = useApplyAiChatModelPreselection();
  const { adoptServerStartedAiChatThread } =
    useAdoptServerStartedAiChatThread();
  const { openAiChatThread } = useOpenAiChatThread();

  const startFrontComponentAiChat = async ({
    applicationId,
    text,
    model,
  }: {
    applicationId: string;
    text: string;
    model?: AiChatModelPreselection;
  }) => {
    applyAiChatModelPreselection(model);

    const threadId = v4();
    const { applicationAccessToken } =
      await loadFrontComponentApplicationTokenPair(applicationId);
    const { data } = await apolloClient.mutate({
      mutation: SendChatMessageDocument,
      variables: {
        threadId,
        text,
        messageId: v4(),
        modelId: getAiChatModelIdForRequest(store),
      },
      context: {
        headers: { Authorization: `Bearer ${applicationAccessToken.token}` },
      },
    });

    if (!isDefined(data)) {
      return;
    }

    const startedAt = new Date().toISOString();

    adoptServerStartedAiChatThread({
      thread: {
        id: threadId,
        title: null,
        createdAt: startedAt,
        updatedAt: startedAt,
      },
      isFirstTurnStarted:
        data.sendChatMessage.queued || isDefined(data.sendChatMessage.streamId),
    });
    openAiChatThread({ threadId });
  };

  return { startFrontComponentAiChat };
};
