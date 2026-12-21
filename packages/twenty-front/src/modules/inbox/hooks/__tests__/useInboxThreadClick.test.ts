import { renderHook } from '@testing-library/react';
import { InboxThreadConversationType } from 'twenty-shared/ai';

import { useInboxThreadClick } from '@/inbox/hooks/useInboxThreadClick';

const mockOpenAiChatThread = jest.fn();
const mockNavigateToDefaultInboxView = jest.fn();

jest.mock('@/ai-chat/hooks/useOpenAiChatThread', () => ({
  useOpenAiChatThread: () => ({ openAiChatThread: mockOpenAiChatThread }),
}));

jest.mock('@/inbox/hooks/useNavigateToDefaultInboxView', () => ({
  useNavigateToDefaultInboxView: () => ({
    navigateToDefaultInboxView: mockNavigateToDefaultInboxView,
  }),
}));

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => true,
}));

describe('useInboxThreadClick', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens a DM from chat search in the personal Inbox', () => {
    const { result } = renderHook(() => useInboxThreadClick());

    result.current.handleThreadClick({
      id: 'dm',
      conversationType: InboxThreadConversationType.DIRECT_MESSAGE,
    });

    expect(mockNavigateToDefaultInboxView).toHaveBeenCalledWith({
      threadId: 'dm',
    });
    expect(mockOpenAiChatThread).not.toHaveBeenCalled();
  });

  it('keeps regular chats from search in the side panel', () => {
    const { result } = renderHook(() => useInboxThreadClick());

    result.current.handleThreadClick({
      id: 'chat',
      conversationType: InboxThreadConversationType.STANDARD,
    });

    expect(mockOpenAiChatThread).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: 'chat',
        shouldOpenInFullPage: false,
      }),
    );
    expect(mockNavigateToDefaultInboxView).not.toHaveBeenCalled();
  });
});
