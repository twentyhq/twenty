import { type createStore } from 'jotai';

import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { isAiChatCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatCreditsExhaustedError';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { markWorkspaceCreditsAvailable } from '@/workspace/utils/updateWorkspaceResourceCreditCap';

export const markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted = ({
  store,
  threadId,
}: {
  store: ReturnType<typeof createStore>;
  threadId: string;
}) => {
  const replyError = store.get(
    aiChatThreadReplyErrorFamilyState.atomFamily({ threadId }),
  );

  if (isAiChatCreditsExhaustedError(replyError)) {
    return;
  }

  store.set(currentWorkspaceState.atom, markWorkspaceCreditsAvailable);
};
