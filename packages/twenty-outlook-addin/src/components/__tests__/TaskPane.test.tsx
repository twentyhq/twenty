import { act, render, screen, waitFor } from '@testing-library/react';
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
const chat = vi.hoisted(() => ({ status: 'idle', openInboxThread: vi.fn() }));
const inbox = vi.hoisted(() => ({ updateInboxThreadState: vi.fn() }));

vi.mock('../../hooks/useAgentChat', () => ({
  useAgentChat: () => chat,
}));
vi.mock('../../utils/inbox/updateInboxThreadState', () => ({
  updateInboxThreadState: inbox.updateInboxThreadState,
}));
vi.mock('../TaskPaneHeader', () => ({ TaskPaneHeader: () => null }));
vi.mock('../assistant/AssistantTab', () => ({ AssistantTab: () => null }));
vi.mock('../contact/ContactTab', () => ({ ContactTab: () => null }));
vi.mock('../inbox/InboxTab', () => ({
  InboxTab: ({
    onOpenThread,
  }: {
    onOpenThread: (thread: { id: string; title: string }) => void;
  }) => (
    <button
      type="button"
      onClick={() => onOpenThread({ id: 'thread-1', title: 'Job change' })}
    >
      Open thread
    </button>
  ),
}));
vi.mock('../search/SearchTab', () => ({ SearchTab: () => null }));

const workspace: CurrentWorkspace = {
  name: 'Acme',
  frontendUrl: 'https://acme.twenty.com',
};

describe('TaskPane', () => {
  beforeEach(() => {
    unread.refreshUnreadCount.mockReset();
    chat.openInboxThread.mockReset();
    inbox.updateInboxThreadState.mockReset();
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

  it('opens an Inbox conversation, marks it read, then refreshes the count', async () => {
    let markRead: () => void = () => {};

    inbox.updateInboxThreadState.mockReturnValue(
      new Promise<void>((resolve) => {
        markRead = resolve;
      }),
    );

    render(<TaskPane workspace={workspace} onSignOut={vi.fn()} />);

    await userEvent.click(screen.getByRole('tab', { name: /Inbox/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Open thread' }));

    expect(chat.openInboxThread).toHaveBeenCalledWith({
      threadId: 'thread-1',
      title: 'Job change',
      url: 'https://acme.twenty.com/inbox/thread-1',
    });
    expect(inbox.updateInboxThreadState).toHaveBeenCalledWith({
      threadId: 'thread-1',
      action: 'READ',
    });
    expect(unread.refreshUnreadCount).not.toHaveBeenCalled();

    await act(async () => markRead());

    expect(unread.refreshUnreadCount).toHaveBeenCalledTimes(1);
  });

  it('logs a failed mark-as-read and leaves the count as it was', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    inbox.updateInboxThreadState.mockRejectedValue(new Error('Offline'));

    render(<TaskPane workspace={workspace} onSignOut={vi.fn()} />);

    await userEvent.click(screen.getByRole('tab', { name: /Inbox/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Open thread' }));

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(unread.refreshUnreadCount).not.toHaveBeenCalled();

    warn.mockRestore();
  });
});
