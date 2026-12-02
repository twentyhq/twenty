import { type createStore } from 'jotai';

import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { getAiChatPageThreadId } from '@/ai-chat/utils/getAiChatPageThreadId';

export const getCurrentAiChatPageThreadId = (
  store: ReturnType<typeof createStore>,
) =>
  getAiChatPageThreadId({
    pathname: window.location.pathname,
    newAiChatThreadId: store.get(newAiChatThreadIdState.atom),
    shouldUseInboxRecordRoutes: store.get(
      shouldUseInboxRecordRoutesSelector.atom,
    ),
  });
