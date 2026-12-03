import { createStore } from 'jotai';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { inboxDirectMessageSuggestedMembersSelector } from '@/inbox/states/selectors/inboxDirectMessageSuggestedMembersSelector';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const buildMember = ({ id, firstName }: { id: string; firstName: string }) => ({
  ...mockedWorkspaceMemberData,
  id,
  name: { firstName, lastName: '' },
});

const buildDirectMessageThread = ({
  id,
  peerWorkspaceMemberId,
  isCurrentMemberFirst = true,
}: {
  id: string;
  peerWorkspaceMemberId: string;
  isCurrentMemberFirst?: boolean;
}): AiChatThreadRecord => ({
  __typename: 'AgentChatThread',
  id,
  title: id,
  conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
  directMessageFirstWorkspaceMemberId: isCurrentMemberFirst
    ? mockedWorkspaceMemberData.id
    : peerWorkspaceMemberId,
  directMessageSecondWorkspaceMemberId: isCurrentMemberFirst
    ? peerWorkspaceMemberId
    : mockedWorkspaceMemberData.id,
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
    ...MEMBER_NAMES.map((name) =>
      buildMember({ id: name.toLowerCase(), firstName: name }),
    ),
  ]);

  return store;
};

const getSuggestedNames = (store: ReturnType<typeof setUpStore>) =>
  store
    .get(inboxDirectMessageSuggestedMembersSelector.atom)
    .map(({ name }) => name);

describe('inboxDirectMessageSuggestedMembersSelector', () => {
  it('suggests members without a direct message, online members first', () => {
    const store = setUpStore([
      buildDirectMessageThread({ id: 'dm-bob', peerWorkspaceMemberId: 'bob' }),
    ]);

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
      'Karim',
    ]);
  });

  it('leaves out members who already have a direct message', () => {
    const store = setUpStore(
      MEMBER_NAMES.slice(0, 10).map((name) =>
        buildDirectMessageThread({
          id: `dm-${name}`,
          peerWorkspaceMemberId: name.toLowerCase(),
        }),
      ),
    );

    expect(getSuggestedNames(store)).toEqual(['Karim']);
  });

  it('suggests no one to the only member of a workspace', () => {
    const store = setUpStore([]);

    store.set(currentWorkspaceMembersState.atom, [mockedWorkspaceMemberData]);

    expect(getSuggestedNames(store)).toEqual([]);
  });

  it('leaves out a peer who started the direct message', () => {
    const store = setUpStore([
      buildDirectMessageThread({
        id: 'dm-bob',
        peerWorkspaceMemberId: 'bob',
        isCurrentMemberFirst: false,
      }),
    ]);

    expect(getSuggestedNames(store)).not.toContain('Bob');
  });
});
