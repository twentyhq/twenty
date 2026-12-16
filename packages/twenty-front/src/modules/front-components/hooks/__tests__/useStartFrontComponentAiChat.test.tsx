import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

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
const enqueueToast = jest.fn();
jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast }),
}));
const openAiChatThread = jest.fn();
jest.mock('@/ai-chat/hooks/useOpenAiChatThread', () => ({
  useOpenAiChatThread: () => ({ openAiChatThread }),
}));
const adoptServerStartedAiChatThread = jest.fn();
jest.mock('@/inbox/hooks/useAdoptServerStartedAiChatThread', () => ({
  useAdoptServerStartedAiChatThread: () => ({ adoptServerStartedAiChatThread }),
}));
jest.mock('@/ai-chat/composer/hooks/useApplyAiChatModelPreselection', () => ({
  useApplyAiChatModelPreselection: () => ({
    applyAiChatModelPreselection: jest.fn(),
  }),
}));
jest.mock('@/ai-chat/utils/getAiChatModelIdForRequest', () => ({
  getAiChatModelIdForRequest: () => 'model-id',
}));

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

  it('sends the first message with the application token, then opens the chat', async () => {
    mutate.mockResolvedValue({
      data: { sendChatMessage: { queued: false, streamId: 'stream-id' } },
    });

    await startChat();

    expect(loadFrontComponentApplicationTokenPair).toHaveBeenCalledWith(
      'application-id',
    );
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          threadId: expect.any(String),
          messageId: expect.any(String),
          text: 'Summarize this company',
          modelId: 'model-id',
        },
        context: {
          headers: { Authorization: 'Bearer application-access-token' },
        },
      }),
    );

    const { threadId } = mutate.mock.calls[0][0].variables;

    expect(adoptServerStartedAiChatThread).toHaveBeenCalledWith({
      thread: expect.objectContaining({ id: threadId, title: null }),
      isFirstTurnStarted: true,
    });
    expect(openAiChatThread).toHaveBeenCalledWith({ threadId });
  });

  it('shows the error and opens no chat when the application could not start one', async () => {
    mutate.mockRejectedValue(new Error('Forbidden'));

    await startChat();

    expect(enqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'error' }),
    );
    expect(openAiChatThread).not.toHaveBeenCalled();
  });
});
