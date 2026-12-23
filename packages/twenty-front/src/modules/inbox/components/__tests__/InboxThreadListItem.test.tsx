import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { InboxThreadListItem } from '@/inbox/components/InboxThreadListItem';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';
import { addTestChatObjectMetadataItems } from '~/testing/utils/addTestChatObjectMetadataItems';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

jest.mock('@/inbox/components/InboxThreadActionsDropdown', () => ({
  InboxThreadActionsDropdown: () => null,
}));

jest.mock('@/ai-chat/threads/hooks/useAiChatThreadRename', () => ({
  useAiChatThreadRename: () => ({
    isRenaming: false,
    draftTitle: '',
    setDraftTitle: jest.fn(),
    startRename: jest.fn(),
    cancelRename: jest.fn(),
    commitRename: jest.fn(),
  }),
}));

const buildThread = (
  thread: Partial<AiChatThreadRecord>,
): AiChatThreadRecord => ({
  __typename: 'InboxThread',
  id: '6f1c2b0e-7a4d-4e8b-9c3f-2d5a1b8e7c60',
  title: 'Q3 renewal outreach',
  deletedAt: null,
  createdAt: '2026-09-07T00:00:00.000Z',
  updatedAt: '2026-09-07T00:00:00.000Z',
  lastMessageText: 'Which plan should I quote?',
  ...thread,
});

const SALES_CHANNEL = {
  id: '3d8a1f5c-6b2e-4c9d-8e7f-0a1b2c3d4e5f',
  name: 'Sales',
  icon: 'IconCoins',
  color: 'green',
  position: 1,
  applicationId: 'workspace-custom-application-id',
  isAccessible: true,
  roleIds: [],
};

const renderListItem = (thread: AiChatThreadRecord) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <MemoryRouter>
        <I18nProvider i18n={i18n}>
          <InboxThreadListItem
            thread={thread}
            isSelected={false}
            onClick={jest.fn()}
          />
        </I18nProvider>
      </MemoryRouter>
    </JotaiProvider>,
  );

describe('InboxThreadListItem', () => {
  beforeEach(() => {
    resetJotaiStore();
  });

  it('shows the channel a chat belongs to next to its time', () => {
    jotaiStore.set(aiChatChannelsState.atom, [SALES_CHANNEL]);

    renderListItem(buildThread({ channelId: SALES_CHANNEL.id }));

    expect(screen.getByTitle('Sales')).toBeInTheDocument();
    expect(screen.getByText('In Sales')).toBeInTheDocument();
  });

  it('shows no channel for a chat outside channels', () => {
    jotaiStore.set(aiChatChannelsState.atom, [SALES_CHANNEL]);

    renderListItem(buildThread({ channelId: null }));

    expect(screen.queryByTitle('Sales')).not.toBeInTheDocument();
  });

  it('shows the initial of a thread without avatar', () => {
    renderListItem(buildThread({}));

    expect(screen.getByText('Q')).toBeInTheDocument();
  });

  it('shows the avatar of a thread in place of its initial', () => {
    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    addTestChatObjectMetadataItems(jotaiStore);

    renderListItem(
      buildThread({
        avatar: {
          iconName: null,
          iconColor: null,
          emoji: '🚀',
          backgroundColor: null,
          files: null,
        },
      }),
    );

    expect(screen.getByText('🚀')).toBeInTheDocument();
    expect(screen.queryByText('Q')).not.toBeInTheDocument();
  });
});
