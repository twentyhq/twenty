import { useApolloClient } from '@apollo/client/react';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { SendQueuedChatMessagesNowDocument } from '~/generated-metadata/graphql';

export const useSendAiChatQueuedMessagesNow = ({
  threadId,
}: {
  threadId: string;
}) => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();

  const sendQueuedMessagesNow = async () => {
    try {
      await apolloClient.mutate({
        mutation: SendQueuedChatMessagesNowDocument,
        variables: { threadId },
      });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return { sendQueuedMessagesNow };
};
