import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { useApplyAiChatModelPreselection } from '@/ai-chat/composer/hooks/useApplyAiChatModelPreselection';
import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { type AiChatModelPreselection } from '@/ai-chat/types/AiChatModelPreselection';
import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { getAiChatReplyStatusUnlessStreaming } from '@/ai-chat/utils/getAiChatReplyStatusUnlessStreaming';
import { useFrontComponentApplicationTokenPair } from '@/front-components/hooks/useFrontComponentApplicationTokenPair';
import { useAddInboxThread } from '@/inbox/hooks/useAddInboxThread';
import { StartApplicationChatDocument } from '~/generated-metadata/graphql';

export const useStartFrontComponentAiChat = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { loadFrontComponentApplicationTokenPair } =
    useFrontComponentApplicationTokenPair();
  const { applyAiChatModelPreselection } = useApplyAiChatModelPreselection();
  const { addInboxThread } = useAddInboxThread();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();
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

    addInboxThread({
      id: thread.id,
      title: thread.title ?? null,
      createdAt: thread.createdAt,
      updatedAt: thread.updatedAt,
      deletedAt: null,
    });
    void refreshAiChatThreadPermissions([thread.id]);
    store.set(
      aiChatThreadReplyStatusFamilyState.atomFamily({ threadId: thread.id }),
      getAiChatReplyStatusUnlessStreaming('awaiting-first-chunk'),
    );
    openAiChatThread({ threadId: thread.id });
  };

  return { startFrontComponentAiChat };
};
