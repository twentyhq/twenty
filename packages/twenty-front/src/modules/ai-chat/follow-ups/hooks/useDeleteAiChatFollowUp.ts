import { useMutation } from '@apollo/client/react';
import { useToast } from 'twenty-ui/components/feedback';

import { refetchAiChatThreadMessages } from '@/ai-chat/utils/refetchAiChatThreadMessages';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { DeleteChatFollowUpDocument } from '~/generated-metadata/graphql';

export const useDeleteAiChatFollowUp = ({ threadId }: { threadId: string }) => {
  const [deleteChatFollowUp] = useMutation(DeleteChatFollowUpDocument);
  const { enqueueToast } = useToast();

  const deleteAiChatFollowUp = async (id: string) => {
    try {
      await deleteChatFollowUp({ variables: { threadId, id } });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }

    refetchAiChatThreadMessages(threadId);
  };

  return { deleteAiChatFollowUp };
};
