import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { PreComputedChipGeneratorsProvider } from '@/object-metadata/components/PreComputedChipGeneratorsProvider';
import { ChatThreadsCardContent } from '@/page-layout/widgets/chat-threads/components/ChatThreadsCardContent';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { getTestObjectMetadataItemsWithChat } from '~/testing/utils/getTestObjectMetadataItemsWithChat';

const NETWORK_ERROR = new Error('Failed to fetch');

const handleThreadClick = jest.fn();
type UseAiChatThreadClickOptions = { resetNavigationStack?: boolean };

const useAiChatThreadClick = jest.fn(
  (_options: UseAiChatThreadClickOptions) => ({
    handleThreadClick,
  }),
);

jest.mock('@/ai-chat/threads/hooks/useAiChatThreadClick', () => ({
  useAiChatThreadClick: (options: UseAiChatThreadClickOptions) =>
    useAiChatThreadClick(options),
}));

jest.mock('@/inbox/components/InboxThreadActionsDropdown', () => ({
  InboxThreadActionsDropdown: () => null,
}));

const THREAD: AiChatThreadRecord = {
  __typename: 'InboxThread',
  id: '20202020-0000-4000-8000-0000000000aa',
  title: 'Pricing questions',
  deletedAt: null,
  createdAt: '2026-10-01T10:00:00.000Z',
  updatedAt: '2026-10-01T10:00:00.000Z',
  lastActivityAt: '2026-10-01T10:00:00.000Z',
};

const renderContent = ({
  loading = false,
  error,
  onRetry = jest.fn(),
  threads = [],
}: {
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  threads?: AiChatThreadRecord[];
}) =>
  render(
    <I18nProvider i18n={i18n}>
      <MemoryRouter>
        <PreComputedChipGeneratorsProvider>
          <ChatThreadsCardContent
            loading={loading}
            error={error}
            onRetry={onRetry}
            onDetachThread={jest.fn()}
            threads={threads}
          />
        </PreComputedChipGeneratorsProvider>
      </MemoryRouter>
    </I18nProvider>,
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        objectMetadataItems: getTestObjectMetadataItemsWithChat(
          getTestEnrichedObjectMetadataItemsMock(),
        ),
      }),
    },
  );

describe('ChatThreadsCardContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens a chat on top of the side panel, so back returns to the record', async () => {
    renderContent({ threads: [THREAD] });

    await userEvent.click(screen.getByText('Pricing questions'));

    expect(useAiChatThreadClick).toHaveBeenCalledWith({
      resetNavigationStack: false,
    });
    expect(handleThreadClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: THREAD.id }),
    );
  });

  it('does not claim the record has no conversations while loading', () => {
    renderContent({ loading: true });

    expect(screen.queryByText('No conversations')).not.toBeInTheDocument();
    expect(
      screen.queryByText("We couldn't load the conversations"),
    ).not.toBeInTheDocument();
  });

  it('reports a failed load rather than an empty record, and retries', async () => {
    const onRetry = jest.fn();

    renderContent({ error: NETWORK_ERROR, onRetry });

    expect(
      screen.getByText("We couldn't load the conversations"),
    ).toBeInTheDocument();
    expect(screen.queryByText('No conversations')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state once the record is known to have none', () => {
    renderContent({});

    expect(screen.getByText('No conversations')).toBeInTheDocument();
  });
});
