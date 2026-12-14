import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { useApplyAiChatModelPreselection } from '@/ai-chat/composer/hooks/useApplyAiChatModelPreselection';
import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { useAdoptServerStartedAiChatThread } from '@/inbox/hooks/useAdoptServerStartedAiChatThread';
import { type AiChatModelPreselection } from '@/ai-chat/types/AiChatModelPreselection';
import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { useFrontComponentApplicationTokenPair } from '@/front-components/hooks/useFrontComponentApplicationTokenPair';
import { StartApplicationChatDocument } from '~/generated-metadata/graphql';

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

    const { applicationAccessToken } =
      await loadFrontComponentApplicationTokenPair(applicationId);
    const { data } = await apolloClient.mutate({
      mutation: StartApplicationChatDocument,
      variables: { text, modelId: getAiChatModelIdForRequest(store) },
      context: {
        headers: { Authorization: `Bearer ${applicationAccessToken.token}` },
      },
    });
    const thread = data?.startApplicationChat;

    if (!isDefined(thread)) {
      return;
    }

    adoptServerStartedAiChatThread({ thread, isFirstTurnStarted: true });
    openAiChatThread({ threadId: thread.id });
  };

  return { startFrontComponentAiChat };
};
