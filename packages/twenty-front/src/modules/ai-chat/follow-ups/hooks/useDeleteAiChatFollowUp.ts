import { useMutation } from '@apollo/client/react';

import { refetchAiChatThreadMessages } from '@/ai-chat/utils/refetchAiChatThreadMessages';
import { DeleteChatSubscriptionDocument } from '~/generated-metadata/graphql';

export const useDeleteAiChatFollowUp = ({ threadId }: { threadId: string }) => {
  const [deleteChatSubscription] = useMutation(DeleteChatSubscriptionDocument);

  const deleteAiChatFollowUp = async (id: string) => {
    await deleteChatSubscription({ variables: { threadId, id } });

    refetchAiChatThreadMessages(threadId);
  };

  return { deleteAiChatFollowUp };
};
