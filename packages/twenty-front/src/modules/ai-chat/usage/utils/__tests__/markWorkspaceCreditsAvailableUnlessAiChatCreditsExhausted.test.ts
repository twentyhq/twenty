import { createStore } from 'jotai';

import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted } from '@/ai-chat/usage/utils/markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted';
import { AiChatErrorCode } from '@/ai-chat/utils/aiChatErrorCode';
import { createAiChatCodedError } from '@/ai-chat/utils/createAiChatCodedError';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { hasReachedCurrentBillingPeriodCapSelector } from '@/workspace/states/hasReachedCurrentBillingPeriodCapSelector';
import { markWorkspaceCreditsExhausted } from '@/workspace/utils/updateWorkspaceResourceCreditCap';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const THREAD_ID = 'thread-1';

const createStoreWithExhaustedCredits = () => {
  const store = createStore();

  store.set(
    currentWorkspaceState.atom,
    markWorkspaceCreditsExhausted(mockCurrentWorkspace),
  );

  return store;
};

describe('markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted', () => {
  it('marks workspace credits available when the reply did not run out of credits', () => {
    const store = createStoreWithExhaustedCredits();

    markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted({
      store,
      threadId: THREAD_ID,
    });

    expect(store.get(hasReachedCurrentBillingPeriodCapSelector.atom)).toBe(
      false,
    );
  });

  it('keeps workspace credits exhausted when the reply ran out of credits', () => {
    const store = createStoreWithExhaustedCredits();

    store.set(
      aiChatThreadReplyErrorFamilyState.atomFamily({ threadId: THREAD_ID }),
      createAiChatCodedError('refused', AiChatErrorCode.CREDITS_EXHAUSTED),
    );

    markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted({
      store,
      threadId: THREAD_ID,
    });

    expect(store.get(hasReachedCurrentBillingPeriodCapSelector.atom)).toBe(
      true,
    );
  });
});
