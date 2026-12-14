import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { useIsAiChatAssistantParticipant } from '@/ai-chat/composer/hooks/useIsAiChatAssistantParticipant';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const NEW_CHAT_THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const THREAD_ID = '20202020-0000-4000-8000-0000000000bb';

const renderForThread = (threadId: string) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={jotaiStore}>
      <AiChatTestInstance threadId={threadId}>{children}</AiChatTestInstance>
    </JotaiProvider>
  );

  return renderHook(() => useIsAiChatAssistantParticipant(), {
    wrapper: Wrapper,
  });
};

describe('useIsAiChatAssistantParticipant', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(newAiChatThreadIdState.atom, NEW_CHAT_THREAD_ID);
  });

  it('includes the assistant in a new chat by default', () => {
    const { result } = renderForThread(NEW_CHAT_THREAD_ID);

    expect(result.current).toBe(true);
  });

  it('follows the thread once the chat exists', () => {
    jotaiStore.set(recordStoreFamilyState.atomFamily(THREAD_ID), {
      __typename: 'AgentChatThread',
      id: THREAD_ID,
      isAssistantParticipant: false,
    });

    const { result } = renderForThread(THREAD_ID);

    expect(result.current).toBe(false);
  });

  it('keeps the assistant while the thread is loading', () => {
    const { result } = renderForThread(THREAD_ID);

    expect(result.current).toBe(true);
  });
});
