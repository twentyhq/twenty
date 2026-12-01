import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type InboxThread } from '../../../types/InboxThread';
import { InboxTab } from '../InboxTab';

const api = vi.hoisted(() => ({
  fetchInboxThreads: vi.fn(),
  updateInboxThreadState: vi.fn(),
}));

vi.mock('../../../utils/inbox/fetchInboxThreads', () => ({
  fetchInboxThreads: api.fetchInboxThreads,
}));
vi.mock('../../../utils/inbox/updateInboxThreadState', () => ({
  updateInboxThreadState: api.updateInboxThreadState,
}));

const agentThread: InboxThread = {
  id: 'thread-1',
  title: 'Follow up with Acme',
  lastMessageText: 'I created the task.',
  lastActivityAt: null,
  isDirectMessage: false,
};

const directMessage: InboxThread = {
  id: 'thread-2',
  title: 'Grace Hopper',
  lastMessageText: 'See you tomorrow',
  lastActivityAt: null,
  isDirectMessage: true,
};

describe('InboxTab', () => {
  beforeEach(() => {
    api.fetchInboxThreads.mockReset();
    api.updateInboxThreadState.mockReset();
    api.fetchInboxThreads.mockResolvedValue([agentThread, directMessage]);
    api.updateInboxThreadState.mockResolvedValue(undefined);
  });

  it('opens an agent conversation in the assistant and a direct message in Twenty', async () => {
    const onOpenThread = vi.fn();

    render(
      <InboxTab
        frontendUrl="https://acme.twenty.com"
        isAssistantBusy={false}
        onOpenThread={onOpenThread}
      />,
    );

    await userEvent.click(
      await screen.findByRole('button', { name: /^Follow up with Acme/ }),
    );

    expect(onOpenThread).toHaveBeenCalledWith('thread-1');
    expect(screen.getByRole('link', { name: /Grace Hopper/ })).toHaveAttribute(
      'href',
      'https://acme.twenty.com/inbox/thread-2',
    );
  });

  it('loads the chosen filter', async () => {
    render(
      <InboxTab
        frontendUrl="https://acme.twenty.com"
        isAssistantBusy={false}
        onOpenThread={vi.fn()}
      />,
    );

    await screen.findByText('Follow up with Acme');
    await userEvent.click(screen.getByRole('button', { name: 'Needs input' }));

    await waitFor(() =>
      expect(api.fetchInboxThreads).toHaveBeenLastCalledWith('needsInput'),
    );
    expect(screen.getByRole('button', { name: 'Needs input' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('marks a conversation as done and takes it off the list', async () => {
    render(
      <InboxTab
        frontendUrl="https://acme.twenty.com"
        isAssistantBusy={false}
        onOpenThread={vi.fn()}
      />,
    );

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Mark as done: Follow up with Acme',
      }),
    );

    expect(api.updateInboxThreadState).toHaveBeenCalledWith({
      threadId: 'thread-1',
      action: 'ARCHIVE',
      snoozedUntil: undefined,
    });
    expect(screen.queryByText('Follow up with Acme')).not.toBeInTheDocument();
  });

  it('puts a conversation back when snoozing fails', async () => {
    api.updateInboxThreadState.mockRejectedValue(new Error('Not allowed'));

    render(
      <InboxTab
        frontendUrl="https://acme.twenty.com"
        isAssistantBusy={false}
        onOpenThread={vi.fn()}
      />,
    );

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Snooze until tomorrow: Follow up with Acme',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Not allowed');
    expect(screen.getByText('Follow up with Acme')).toBeVisible();
  });
});
