import { createStore } from 'jotai';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { inboxVisibleRecentThreadsSelector } from '@/inbox/states/selectors/inboxVisibleRecentThreadsSelector';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';

const LAST_ACTIVITY_AT = '2026-10-01T10:00:00.000Z';

const buildThread = (id: string): AiChatThreadRecord => ({
  __typename: 'InboxThread',
  id,
  title: id,
  deletedAt: null,
  createdAt: LAST_ACTIVITY_AT,
  updatedAt: LAST_ACTIVITY_AT,
  lastActivityAt: LAST_ACTIVITY_AT,
});

describe('inboxVisibleRecentThreadsSelector', () => {
  it('lists own chats and followed channel chats, excluding deleted chats', () => {
    const store = createStore();
    const ownChat = buildThread('own');
    const followedChat = { ...buildThread('followed'), channelId: 'channel' };

    setInboxThreadList({
      store,
      threads: [
        ownChat,
        followedChat,
        { ...buildThread('read'), channelId: 'channel' },
        { ...buildThread('deleted'), deletedAt: LAST_ACTIVITY_AT },
      ],
    });
    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {
        [followedChat.id]: {
          __typename: 'AgentChatThreadParticipant',
          id: 'participant',
          threadId: followedChat.id,
          lastReadAt: LAST_ACTIVITY_AT,
          archivedAt: null,
          snoozedUntil: null,
          isSubscribed: true,
          lastMentionedAt: null,
          mentionsResolvedAt: null,
          updatedAt: LAST_ACTIVITY_AT,
        },
      },
    });

    expect(store.get(inboxVisibleRecentThreadsSelector.atom)).toEqual([
      ownChat,
      followedChat,
    ]);
  });
});
