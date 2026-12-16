import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { setInboxThreadMetadata } from '@/inbox/testing/setInboxThreadMetadata';
import { SidePanelSnoozeAiChatPage } from '@/side-panel/pages/snooze-ai-chat/components/SidePanelSnoozeAiChatPage';
import { inboxSnoozeTargetComponentState } from '@/side-panel/states/inboxSnoozeTargetComponentState';
import { inboxThreadSelectionComponentState } from '@/side-panel/states/inboxThreadSelectionComponentState';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { AgentChatInboxActionTarget } from '~/generated-metadata/graphql';

const updateAiChatThreadInboxState = jest.fn();
const snoozeInboxThreadsInChannel = jest.fn();
const closeSidePanelMenu = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState', () => ({
  useUpdateAiChatThreadInboxState: () => ({
    updateAiChatThreadInboxState,
  }),
}));

jest.mock('@/inbox/hooks/useSnoozeInboxThreadsInChannel', () => ({
  useSnoozeInboxThreadsInChannel: () => ({
    snoozeInboxThreadsInChannel,
  }),
}));

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () => ({ refetchQueries: jest.fn() }),
}));

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu }),
}));

const PAGE_ID = 'snooze-page';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <I18nProvider i18n={i18n}>
      <SidePanelPageComponentInstanceContext.Provider
        value={{ instanceId: PAGE_ID }}
      >
        <MemoryRouter>{children}</MemoryRouter>
      </SidePanelPageComponentInstanceContext.Provider>
    </I18nProvider>
  </JotaiProvider>
);

describe('SidePanelSnoozeAiChatPage', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 1, 17, 59));
    jest.clearAllMocks();
    resetJotaiStore();
    setInboxThreadMetadata(jotaiStore);
    jotaiStore.set(
      inboxThreadSelectionComponentState.atomFamily({
        instanceId: PAGE_ID,
      }),
      { threadIds: ['thread-1', 'thread-2'] },
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('snoozes the chats selected when the page opened', async () => {
    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    await act(async () => {
      fireEvent.click(screen.getByText('This evening'));
    });

    expect(closeSidePanelMenu).toHaveBeenCalled();
    expect(updateAiChatThreadInboxState).toHaveBeenCalledWith({
      threadIds: ['thread-1', 'thread-2'],
      filter: { id: { in: ['thread-1', 'thread-2'] } },
      action: 'SNOOZE',
      snoozedUntil: new Date(2026, 9, 1, 18, 0),
    });
  });

  it('snoozes the chats for their channel from a channel view', async () => {
    jotaiStore.set(
      inboxSnoozeTargetComponentState.atomFamily({
        instanceId: PAGE_ID,
      }),
      AgentChatInboxActionTarget.CHANNEL,
    );

    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    await act(async () => {
      fireEvent.click(screen.getByText('This evening'));
    });

    expect(updateAiChatThreadInboxState).not.toHaveBeenCalled();
    expect(snoozeInboxThreadsInChannel).toHaveBeenCalledWith({
      threadIds: ['thread-1', 'thread-2'],
      filter: { id: { in: ['thread-1', 'thread-2'] } },
      snoozedUntil: new Date(2026, 9, 1, 18, 0),
    });
  });

  it('shows when each option ends', () => {
    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    expect(screen.getByText('Today, 6:00 PM')).toBeInTheDocument();
  });

  it('refreshes the options instead of snoozing into the past', () => {
    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    act(() => {
      jest.setSystemTime(new Date(2026, 9, 1, 18, 1));
    });
    fireEvent.click(screen.getByText('This evening'));

    expect(updateAiChatThreadInboxState).not.toHaveBeenCalled();
    expect(screen.queryByText('This evening')).not.toBeInTheDocument();
    expect(screen.getByText('Tomorrow')).toBeInTheDocument();
  });
});
