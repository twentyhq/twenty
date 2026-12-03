import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { fireEvent, render } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { NavigationMenuAiChatDirectMessagesSection } from '@/navigation-menu-item/display/built-in-sections/components/NavigationMenuAiChatDirectMessagesSection';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mockSwitchToNewAiChat = jest.fn();

jest.mock('@/ai-chat/composer/hooks/useSwitchToNewAiChat', () => ({
  useSwitchToNewAiChat: () => ({ switchToNewAiChat: mockSwitchToNewAiChat }),
}));

jest.mock('@/inbox/components/NavigationDrawerInboxDirectMessageItem', () => ({
  NavigationDrawerInboxDirectMessageItem: ({
    directMessage,
  }: {
    directMessage: InboxDirectMessageSidebarItem;
  }) => <div>{directMessage.peer?.name}</div>,
}));

jest.mock(
  '@/inbox/components/NavigationDrawerInboxSuggestedDirectMessageItem',
  () => ({
    NavigationDrawerInboxSuggestedDirectMessageItem: ({
      member,
      onSelect,
    }: {
      member: InboxDirectMessageMember;
      onSelect: (workspaceMemberId: string) => void;
    }) => (
      <button onClick={() => onSelect(member.workspaceMemberId)}>
        {member.name}
      </button>
    ),
  }),
);

jest.mock('@/inbox/components/InboxNewDirectMessageButton', () => ({
  InboxNewDirectMessageButton: () => null,
}));

jest.mock('@/inbox/components/InboxThreadListFetchMoreTrigger', () => ({
  InboxThreadListFetchMoreTrigger: () => null,
}));

jest.mock(
  '@/navigation-menu-item/display/sections/components/NavigationMenuSectionSeeMore',
  () => ({
    NavigationMenuSectionSeeMore: () => <button>See more</button>,
  }),
);

jest.mock(
  '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection',
  () => ({
    CollapsibleNavigationDrawerSection: ({
      label,
      children,
    }: {
      label: string;
      children: ReactNode;
    }) => <section aria-label={label}>{children}</section>,
  }),
);

jest.mock('@/inbox/hooks/useInboxThreadList', () => ({
  useInboxThreadList: () => ({
    inboxThreadList: { hasNextPage: false, endCursor: null },
  }),
}));

jest.mock('@/ai-chat/hooks/useAiChatPageThreadId', () => ({
  useAiChatPageThreadId: () => null,
}));

jest.mock('@/side-panel/hooks/useSidePanelAiChatThreadId', () => ({
  useSidePanelAiChatThreadId: () => null,
}));

jest.mock('@/ai-chat/threads/hooks/useAiChatThreadClick', () => ({
  useAiChatThreadClick: () => ({ handleThreadClick: jest.fn() }),
}));

const buildMember = ({ id, firstName }: { id: string; firstName: string }) => ({
  ...mockedWorkspaceMemberData,
  id,
  name: { firstName, lastName: 'Example' },
});

const buildDirectMessageThread = (peerId: string): AiChatThreadRecord => ({
  __typename: 'AgentChatThread',
  id: `direct-message-${peerId}`,
  title: 'Direct message',
  deletedAt: null,
  createdAt: '2026-09-30T00:00:00.000Z',
  updatedAt: '2026-09-30T00:00:00.000Z',
  conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
  directMessageFirstWorkspaceMemberId: mockedWorkspaceMemberData.id,
  directMessageSecondWorkspaceMemberId: peerId,
});

const setUpWorkspace = ({
  directMessagePeerIds,
  memberNames,
}: {
  directMessagePeerIds: string[];
  memberNames: string[];
}) => {
  setInboxThreadList(
    jotaiStore,
    directMessagePeerIds.map(buildDirectMessageThread),
  );
  jotaiStore.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
  jotaiStore.set(currentWorkspaceMembersState.atom, [
    mockedWorkspaceMemberData,
    ...memberNames.map((name) =>
      buildMember({ id: name.toLowerCase(), firstName: name }),
    ),
  ]);
};

const renderSection = ({
  visibleItemLimit,
  headerAction,
}: {
  visibleItemLimit?: number;
  headerAction?: ReactNode;
}) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <NavigationMenuAiChatDirectMessagesSection
          visibleItemLimit={visibleItemLimit}
          headerAction={headerAction}
        />
      </I18nProvider>
    </JotaiProvider>,
  );

describe('NavigationMenuAiChatDirectMessagesSection', () => {
  beforeEach(() => {
    resetJotaiStore();
    mockSwitchToNewAiChat.mockClear();
  });

  it('fills the rows left under the limit with suggested teammates', () => {
    setUpWorkspace({
      directMessagePeerIds: ['alice'],
      memberNames: ['Alice', 'Bob', 'Carol', 'Dan'],
    });

    const { getByText, queryByText } = renderSection({ visibleItemLimit: 3 });

    expect(getByText('Alice Example')).toBeVisible();
    expect(getByText('Bob Example')).toBeVisible();
    expect(getByText('Carol Example')).toBeVisible();
    expect(queryByText('Dan Example')).toBeNull();
  });

  it('shows no suggestions while direct messages overflow behind See more', () => {
    setUpWorkspace({
      directMessagePeerIds: ['alice', 'bob'],
      memberNames: ['Alice', 'Bob', 'Carol'],
    });

    const { getByText, queryByText } = renderSection({ visibleItemLimit: 1 });

    expect(getByText('See more')).toBeVisible();
    expect(queryByText('Carol Example')).toBeNull();
  });

  it('opens a draft to a suggested teammate', () => {
    setUpWorkspace({ directMessagePeerIds: [], memberNames: ['Bob'] });

    const { getByText } = renderSection({});

    fireEvent.click(getByText('Bob Example'));

    expect(mockSwitchToNewAiChat).toHaveBeenCalledWith({
      directMessageWorkspaceMemberIds: ['bob'],
    });
  });

  it('hides the section for the only member unless it has a header action', () => {
    setUpWorkspace({ directMessagePeerIds: [], memberNames: [] });

    const { queryByRole, unmount } = renderSection({});

    expect(queryByRole('region', { name: 'Direct messages' })).toBeNull();

    unmount();

    const { getByRole } = renderSection({ headerAction: <span /> });

    expect(getByRole('region', { name: 'Direct messages' })).toBeVisible();
  });
});
