import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type CurrentWorkspace } from '../../types/CurrentWorkspace';
import { TaskPane } from '../TaskPane';

const unread = vi.hoisted(() => ({
  unreadCount: 3,
  refreshUnreadCount: vi.fn(),
}));

vi.mock('../../hooks/useInboxUnreadCount', () => ({
  useInboxUnreadCount: () => unread,
}));
vi.mock('../../hooks/useAgentChat', () => ({
  useAgentChat: () => ({ status: 'idle' }),
}));
vi.mock('../TaskPaneHeader', () => ({ TaskPaneHeader: () => null }));
vi.mock('../assistant/AssistantTab', () => ({ AssistantTab: () => null }));
vi.mock('../contact/ContactTab', () => ({ ContactTab: () => null }));
vi.mock('../inbox/InboxTab', () => ({ InboxTab: () => null }));
vi.mock('../search/SearchTab', () => ({ SearchTab: () => null }));

const workspace: CurrentWorkspace = {
  name: 'Acme',
  frontendUrl: 'https://acme.twenty.com',
};

describe('TaskPane', () => {
  beforeEach(() => {
    unread.refreshUnreadCount.mockReset();
  });

  it('shows the unread count on the Inbox tab until the Inbox is opened', async () => {
    render(<TaskPane workspace={workspace} onSignOut={vi.fn()} />);

    expect(
      screen.getByRole('tab', { name: 'Inbox, 3 unread' }),
    ).toHaveTextContent('3');

    await userEvent.click(screen.getByRole('tab', { name: 'Inbox, 3 unread' }));

    expect(screen.getByRole('tab', { name: 'Inbox' })).not.toHaveTextContent(
      '3',
    );
  });

  it('refreshes the count when leaving the Inbox', async () => {
    render(<TaskPane workspace={workspace} onSignOut={vi.fn()} />);

    await userEvent.click(screen.getByRole('tab', { name: /Inbox/ }));
    expect(unread.refreshUnreadCount).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('tab', { name: 'Search' }));
    expect(unread.refreshUnreadCount).toHaveBeenCalledTimes(1);
  });
});
