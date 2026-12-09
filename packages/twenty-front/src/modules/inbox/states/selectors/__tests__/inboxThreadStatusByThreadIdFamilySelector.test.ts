import { createStore } from 'jotai';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { inboxThreadStatusByThreadIdFamilySelector } from '@/inbox/states/selectors/inboxThreadStatusByThreadIdFamilySelector';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';

const LAST_ACTIVITY_AT = '2026-10-01T10:00:00.000Z';
const CHANNEL_ARCHIVED_AT = '2026-10-02T10:00:00.000Z';

const buildThread = (id: string, channelId: string | null) => ({
  __typename: 'AgentChatThread' as const,
  id,
  title: id,
  deletedAt: null,
  createdAt: LAST_ACTIVITY_AT,
  updatedAt: LAST_ACTIVITY_AT,
  lastActivityAt: LAST_ACTIVITY_AT,
  channelId,
  channelArchivedAt: CHANNEL_ARCHIVED_AT,
  channelSnoozedUntil: '2026-10-03T10:00:00.000Z',
});

describe('inboxThreadStatusByThreadIdFamilySelector', () => {
  it('reads the channel status of channel threads in a channel view', () => {
    const store = createStore();

    setInboxThreadList(store, [
      buildThread('channel-thread', 'channel'),
      buildThread('personal-thread', null),
    ]);
    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {},
    });

    const inboxStatusByThreadId = store.get(
      inboxThreadStatusByThreadIdFamilySelector.selectorFamily({
        threadIds: ['channel-thread', 'personal-thread'],
        isInChannelView: true,
      }),
    );

    expect(inboxStatusByThreadId['channel-thread']).toMatchObject({
      scope: 'SNOOZED',
      isChannelCopy: true,
    });
    expect(inboxStatusByThreadId['personal-thread']).toMatchObject({
      isChannelCopy: false,
    });
  });
});
