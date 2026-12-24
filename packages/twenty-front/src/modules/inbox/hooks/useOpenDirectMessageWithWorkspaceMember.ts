import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useInboxThreadClick } from '@/inbox/hooks/useInboxThreadClick';
import { OpenDirectMessageDocument } from '~/generated-metadata/graphql';

export const useOpenDirectMessageWithWorkspaceMember = () => {
  const store = useStore();
  const { enqueueToast } = useToast();
  const { handleDirectMessageClick } = useInboxThreadClick();
  const [openDirectMessage, { loading: isOpeningDirectMessage }] = useMutation(
    OpenDirectMessageDocument,
  );

  const openDirectMessageWithWorkspaceMember = async (
    workspaceMemberId: string,
  ) => {
    if (isOpeningDirectMessage) {
      return;
    }

    try {
      const { data } = await openDirectMessage({
        variables: { workspaceMemberId },
      });
      const threadId = data?.openDirectMessage;
      assertIsDefinedOrThrow(threadId);

      store.set(
        aiChatComposerShouldFocusFamilyState.atomFamily({ threadId }),
        true,
      );
      handleDirectMessageClick(threadId);
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return { openDirectMessageWithWorkspaceMember };
};
