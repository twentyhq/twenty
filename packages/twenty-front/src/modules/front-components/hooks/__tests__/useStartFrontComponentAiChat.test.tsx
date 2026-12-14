import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { useStartFrontComponentAiChat } from '@/front-components/hooks/useStartFrontComponentAiChat';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const mutate = jest.fn();
jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ mutate }),
}));
const loadFrontComponentApplicationTokenPair = jest.fn(async () => ({
  applicationAccessToken: { token: 'application-access-token' },
}));
jest.mock(
  '@/front-components/hooks/useFrontComponentApplicationTokenPair',
  () => ({
    useFrontComponentApplicationTokenPair: () => ({
      loadFrontComponentApplicationTokenPair,
    }),
  }),
);
const openAiChatThread = jest.fn();
jest.mock('@/ai-chat/hooks/useOpenAiChatThread', () => ({
  useOpenAiChatThread: () => ({ openAiChatThread }),
}));
const addInboxThread = jest.fn();
jest.mock('@/inbox/hooks/useAddInboxThread', () => ({
  useAddInboxThread: () => ({ addInboxThread }),
}));
jest.mock('@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions', () => ({
  useRefreshAiChatThreadPermissions: () => ({
    refreshAiChatThreadPermissions: jest.fn(),
  }),
}));
jest.mock('@/ai-chat/composer/hooks/useApplyAiChatModelPreselection', () => ({
  useApplyAiChatModelPreselection: () => ({
    applyAiChatModelPreselection: jest.fn(),
  }),
}));
jest.mock('@/ai-chat/utils/getAiChatModelIdForRequest', () => ({
  getAiChatModelIdForRequest: () => 'model-id',
}));

const THREAD = {
  id: 'thread-id',
  title: null,
  createdAt: '2026-12-14T10:00:00.000Z',
  updatedAt: '2026-12-14T10:00:00.000Z',
};

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
);

const startChat = async () => {
  const { result } = renderHook(() => useStartFrontComponentAiChat(), {
    wrapper: Wrapper,
  });

  await act(async () => {
    await result.current.startFrontComponentAiChat({
      applicationId: 'application-id',
      text: 'Summarize this company',
    });
  });
};

describe('useStartFrontComponentAiChat', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
  });

  it('starts the chat with the application token, then opens it', async () => {
    mutate.mockResolvedValue({ data: { startApplicationChat: THREAD } });

    await startChat();

    expect(loadFrontComponentApplicationTokenPair).toHaveBeenCalledWith(
      'application-id',
    );
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { text: 'Summarize this company', modelId: 'model-id' },
        context: {
          headers: { Authorization: 'Bearer application-access-token' },
        },
      }),
    );
    expect(addInboxThread).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'thread-id' }),
    );
    expect(
      jotaiStore.get(
        aiChatThreadReplyStatusFamilyState.atomFamily({
          threadId: 'thread-id',
        }),
      ),
    ).toBe('awaiting-first-chunk');
    expect(openAiChatThread).toHaveBeenCalledWith({ threadId: 'thread-id' });
  });

  it('opens no chat when the application could not start one', async () => {
    mutate.mockRejectedValue(new Error('Forbidden'));

    await expect(startChat()).rejects.toThrow('Forbidden');
    expect(openAiChatThread).not.toHaveBeenCalled();
  });
});
