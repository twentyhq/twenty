import { createStore } from 'jotai';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { inboxDirectMessageSuggestedMembersSelector } from '@/inbox/states/selectors/inboxDirectMessageSuggestedMembersSelector';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const buildMember = (id: string, firstName: string) => ({
  ...mockedWorkspaceMemberData,
  id,
  name: { firstName, lastName: '' },
});

const buildDirectMessageThread = (
  id: string,
  peerWorkspaceMemberId: string,
): AiChatThreadRecord => ({
  __typename: 'AgentChatThread',
  id,
  title: id,
  conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
  directMessageFirstWorkspaceMemberId: mockedWorkspaceMemberData.id,
  directMessageSecondWorkspaceMemberId: peerWorkspaceMemberId,
  deletedAt: null,
  channelId: null,
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
  lastActivityAt: '2026-11-01T10:00:00.000Z',
});

const MEMBER_NAMES = [
  'Alice',
  'Bob',
  'Chloe',
  'David',
  'Emma',
  'Farah',
  'Gabriel',
  'Hugo',
  'Ines',
  'Jules',
  'Karim',
];

const setUpStore = (threads: AiChatThreadRecord[]) => {
  const store = createStore();

  setInboxThreadList(store, threads);
  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
  store.set(currentWorkspaceMembersState.atom, [
    mockedWorkspaceMemberData,
    ...MEMBER_NAMES.map((name) => buildMember(name.toLowerCase(), name)),
  ]);

  return store;
};

const getSuggestedNames = (store: ReturnType<typeof setUpStore>) =>
  store
    .get(inboxDirectMessageSuggestedMembersSelector.atom)
    .map(({ name }) => name);

describe('inboxDirectMessageSuggestedMembersSelector', () => {
  it('fills the free direct message slots with online members first', () => {
    const store = setUpStore([buildDirectMessageThread('dm-bob', 'bob')]);

    store.set(onlineWorkspaceMemberIdsState.atom, ['emma', 'chloe']);

    expect(getSuggestedNames(store)).toEqual([
      'Chloe',
      'Emma',
      'Alice',
      'David',
      'Farah',
      'Gabriel',
      'Hugo',
      'Ines',
      'Jules',
    ]);
  });

  it('suggests no one once the direct messages fill the section', () => {
    const store = setUpStore(
      MEMBER_NAMES.slice(0, 10).map((name) =>
        buildDirectMessageThread(`dm-${name}`, name.toLowerCase()),
      ),
    );

    expect(getSuggestedNames(store)).toEqual([]);
  });
});
