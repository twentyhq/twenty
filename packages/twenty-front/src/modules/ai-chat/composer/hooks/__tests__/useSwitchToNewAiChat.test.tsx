import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';

const NEW_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const mockOpenAiChatThread = jest.fn();

jest.mock('@/ai-chat/hooks/useOpenAiChatThread', () => ({
  useOpenAiChatThread: () => ({ openAiChatThread: mockOpenAiChatThread }),
}));

const setUpStore = () => {
  const store = createStore();

  store.set(newAiChatThreadIdState.atom, NEW_THREAD_ID);
  store.set(
    aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_THREAD_ID),
    {
      channelId: 'channel-id',
      isAssistantParticipant: true,
      recipientWorkspaceMemberIds: ['previous-member'],
    },
  );

  return store;
};

const switchWith = ({
  store,
  directMessageWorkspaceMemberIds,
  inboxChannelId,
  shouldOpenInFullPage,
  shouldKeepInboxChannelInSidePanel,
  openNewAiChatInSplitView,
}: {
  store: ReturnType<typeof createStore>;
  directMessageWorkspaceMemberIds?: string[];
  inboxChannelId?: string;
  shouldOpenInFullPage?: boolean;
  shouldKeepInboxChannelInSidePanel?: boolean;
  openNewAiChatInSplitView?: () => boolean;
}) => {
  const { result } = renderHook(
    () =>
      useSwitchToNewAiChat({
        shouldOpenInFullPage,
        shouldKeepInboxChannelInSidePanel,
        openNewAiChatInSplitView,
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider store={store}>{children}</Provider>
      ),
    },
  );

  act(() => {
    result.current.switchToNewAiChat({
      directMessageWorkspaceMemberIds,
      inboxChannelId,
    });
  });

  return {
    recipients: store.get(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_THREAD_ID),
    ),
    isRecipientFieldFocused: store.get(
      aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
        threadId: NEW_THREAD_ID,
      }),
    ),
    isComposerFocused: store.get(
      aiChatComposerShouldFocusFamilyState.atomFamily({
        threadId: NEW_THREAD_ID,
      }),
    ),
  };
};

describe('useSwitchToNewAiChat', () => {
  beforeEach(() => {
    mockOpenAiChatThread.mockClear();
  });

  it('leaves the full page alone once the draft opened in split view', () => {
    const { isComposerFocused } = switchWith({
      store: setUpStore(),
      shouldOpenInFullPage: true,
      openNewAiChatInSplitView: () => true,
    });

    expect(mockOpenAiChatThread).not.toHaveBeenCalled();
    expect(isComposerFocused).toBe(true);
  });

  it('keeps the side panel draft out of split view', () => {
    const openNewAiChatInSplitView = jest.fn(() => true);

    switchWith({ store: setUpStore(), openNewAiChatInSplitView });

    expect(openNewAiChatInSplitView).not.toHaveBeenCalled();
    expect(mockOpenAiChatThread).toHaveBeenCalledWith({
      threadId: NEW_THREAD_ID,
      shouldOpenInFullPage: false,
    });
  });

  it.each([
    { shouldKeepInboxChannelInSidePanel: true, channelId: 'viewed-channel' },
    { shouldKeepInboxChannelInSidePanel: false, channelId: null },
  ])(
    'addresses a side panel draft to the viewed channel only when asked to keep it',
    ({ shouldKeepInboxChannelInSidePanel, channelId }) => {
      const { recipients } = switchWith({
        store: setUpStore(),
        inboxChannelId: 'viewed-channel',
        shouldKeepInboxChannelInSidePanel,
      });

      expect(recipients.channelId).toBe(channelId);
    },
  );

  it('opens an empty direct message draft with the To field focused', () => {
    const { recipients, isRecipientFieldFocused, isComposerFocused } =
      switchWith({
        store: setUpStore(),
        directMessageWorkspaceMemberIds: [],
      });

    expect(recipients).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [],
    });
    expect(isRecipientFieldFocused).toBe(true);
    expect(isComposerFocused).toBe(false);
    expect(mockOpenAiChatThread).toHaveBeenCalledWith({
      threadId: NEW_THREAD_ID,
      shouldOpenInFullPage: false,
    });
  });

  it('opens a draft to one teammate without the assistant and focuses the composer', () => {
    const { recipients, isRecipientFieldFocused, isComposerFocused } =
      switchWith({
        store: setUpStore(),
        directMessageWorkspaceMemberIds: ['teammate-id'],
      });

    expect(recipients).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: ['teammate-id'],
    });
    expect(isRecipientFieldFocused).toBe(false);
    expect(isComposerFocused).toBe(true);
  });

  it('keeps the current recipients when no direct message is requested', () => {
    const { recipients, isRecipientFieldFocused, isComposerFocused } =
      switchWith({ store: setUpStore() });

    expect(recipients).toEqual({
      channelId: null,
      isAssistantParticipant: true,
      recipientWorkspaceMemberIds: ['previous-member'],
    });
    expect(isRecipientFieldFocused).toBe(false);
    expect(isComposerFocused).toBe(true);
  });

  it('addresses the assistant again when the current draft is a direct message', () => {
    const store = setUpStore();

    store.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_THREAD_ID),
      {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: ['teammate-id'],
      },
    );

    const { recipients, isRecipientFieldFocused, isComposerFocused } =
      switchWith({ store });

    expect(recipients).toEqual({
      channelId: null,
      isAssistantParticipant: true,
      recipientWorkspaceMemberIds: [],
    });
    expect(isRecipientFieldFocused).toBe(false);
    expect(isComposerFocused).toBe(true);
  });
});
