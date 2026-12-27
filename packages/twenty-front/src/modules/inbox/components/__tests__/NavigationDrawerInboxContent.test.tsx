import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, within } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { NavigationDrawerInboxContent } from '@/inbox/components/NavigationDrawerInboxContent';
import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const buildThread = (title: string): AiChatThreadRecord => ({
  __typename: 'InboxThread',
  id: title,
  title,
  deletedAt: null,
  createdAt: '2026-09-30T00:00:00.000Z',
  updatedAt: '2026-09-30T00:00:00.000Z',
});

const DIRECT_MESSAGE_PEER_ID = 'peer-member';

let mockThreads: AiChatThreadRecord[] = [];
let mockDirectMessages: AiChatThreadRecord[] = [];

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => false,
}));

jest.mock('@/inbox/components/NavigationDrawerInboxDirectMessageItem', () => ({
  NavigationDrawerInboxDirectMessageItem: ({
    directMessage,
  }: {
    directMessage: InboxDirectMessageSidebarItem;
  }) => <div>{directMessage.peer?.name}</div>,
}));

jest.mock('@/inbox/components/InboxNewDirectMessageButton', () => ({
  InboxNewDirectMessageButton: () => null,
}));

jest.mock('@/inbox/hooks/useOpenDirectMessageWithWorkspaceMember', () => ({
  useOpenDirectMessageWithWorkspaceMember: () => ({
    openDirectMessageWithWorkspaceMember: jest.fn(),
  }),
}));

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

jest.mock('@/inbox/hooks/useInboxAttention', () => ({
  useInboxAttention: () => ({
    directMessages: [],
    getDirectMessageAttentionLevel: () => 'NONE',
  }),
}));

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: ({
    filter,
  }: {
    filter: { conversationType: { eq: InboxThreadConversationType } };
  }) => ({
    records:
      filter.conversationType.eq === InboxThreadConversationType.DIRECT_MESSAGE
        ? mockDirectMessages
        : mockThreads,
    loading: false,
    objectMetadataItem: { id: 'threads' },
    queryIdentifier: 'threads',
  }),
}));

jest.mock('@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions', () => ({
  useRefreshAiChatThreadPermissions: () => ({
    refreshAiChatThreadPermissions: jest.fn(),
  }),
}));

jest.mock('@/ai-chat/hooks/useAiChatPageThreadId', () => ({
  useAiChatPageThreadId: () => null,
}));

jest.mock('@/inbox/hooks/useInboxThreadClick', () => ({
  useInboxThreadClick: () => ({
    handleThreadClick: jest.fn(),
    handleDirectMessageClick: jest.fn(),
  }),
}));

jest.mock(
  '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded',
  () => ({
    useIsNavigationDrawerContentExpanded: () => true,
  }),
);

jest.mock('@/inbox/components/NavigationDrawerPersonalInboxLink', () => ({
  NavigationDrawerPersonalInboxLink: () => <button>Inbox</button>,
}));

jest.mock('@/inbox/components/NavigationDrawerInboxChannelsSection', () => ({
  NavigationDrawerInboxChannelsSection: () => null,
}));

jest.mock('@/inbox/components/NavigationDrawerInboxThreadSection', () => ({
  NavigationDrawerInboxThreadSection: ({
    title,
    threads,
  }: {
    title: string;
    threads: InboxThreadListItemData[];
  }) => (
    <section aria-label={title}>
      {threads.map((thread) => (
        <div key={thread.id}>{thread.title}</div>
      ))}
    </section>
  ),
}));

const renderContent = () =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <NavigationDrawerInboxContent />
      </I18nProvider>
    </JotaiProvider>,
  );

describe('NavigationDrawerInboxContent', () => {
  beforeEach(() => {
    resetJotaiStore();
    mockDirectMessages = [];
    mockThreads = [];
  });

  it('shows the personal Inbox link', () => {
    const { getByRole } = renderContent();

    expect(getByRole('button', { name: 'Inbox' })).toBeInTheDocument();
  });

  it('shows the first five recent chats', () => {
    mockThreads = Array.from({ length: 8 }, (_, index) =>
      buildThread(`Chat ${index}`),
    );
    const { getByRole } = renderContent();

    const recents = getByRole('region', { name: 'Recent' });

    expect(within(recents).getAllByText(/^Chat \d$/)).toHaveLength(5);
    expect(within(recents).getByText('Chat 0')).toBeVisible();
    expect(within(recents).queryByText('Chat 5')).toBeNull();
  });

  it('lists direct messages separately from recent chats', () => {
    mockDirectMessages = [
      {
        ...buildThread('Direct message'),
        conversationType: InboxThreadConversationType.DIRECT_MESSAGE,
        directMessageFirstWorkspaceMemberId: mockedWorkspaceMemberData.id,
        directMessageSecondWorkspaceMemberId: DIRECT_MESSAGE_PEER_ID,
      },
    ];
    mockThreads = [buildThread('Pipeline review')];
    jotaiStore.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
      {
        ...mockedWorkspaceMemberData,
        id: DIRECT_MESSAGE_PEER_ID,
        name: { firstName: 'Alice', lastName: 'Example' },
      },
    ]);

    const { getByRole } = renderContent();

    const directMessages = getByRole('region', { name: 'Direct messages' });
    const recents = getByRole('region', { name: 'Recent' });

    expect(within(directMessages).getByText('Alice Example')).toBeVisible();
    expect(within(recents).getByText('Pipeline review')).toBeVisible();
    expect(within(recents).queryByText('Direct message')).toBeNull();
  });
});
