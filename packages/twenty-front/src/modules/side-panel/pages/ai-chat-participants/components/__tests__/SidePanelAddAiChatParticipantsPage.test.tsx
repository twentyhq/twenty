import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { AGENT_CHAT_THREAD_PARTICIPANTS_ADD_MAX_COUNT } from 'twenty-shared/ai';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { SidePanelAddAiChatParticipantsPage } from '@/side-panel/pages/ai-chat-participants/components/SidePanelAddAiChatParticipantsPage';
import { aiChatParticipantsThreadIdComponentState } from '@/side-panel/states/aiChatParticipantsThreadIdComponentState';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { AppToaster } from '@/ui/feedback/toast/components/AppToaster';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

const mutate = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ mutate }),
}));

const page = { instanceId: 'add-participants' };
const thread = recordStoreFamilyState.atomFamily('thread');
const members = ['Jane', 'Jack', 'Phil'];

const renderPage = (names = members) => {
  jotaiStore.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
  jotaiStore.set(
    currentWorkspaceMembersState.atom,
    [mockedWorkspaceMemberData.id, 'Owner', 'Writer', ...names].map((id) => ({
      id,
      name: { firstName: id, lastName: 'Test' },
      userId: id,
      userEmail: `${id}@example.com`,
    })),
  );
  jotaiStore.set(thread, {
    __typename: 'AgentChatThread',
    id: 'thread',
    workspaceMemberId: 'Owner',
    writerWorkspaceMemberIds: ['Writer'],
  });
  jotaiStore.set(
    aiChatParticipantsThreadIdComponentState.atomFamily(page),
    'thread',
  );

  render(
    <JotaiProvider store={jotaiStore}>
      <SidePanelPageComponentInstanceContext.Provider value={page}>
        <MemoryRouter>
          <ToastProvider>
            <AppToaster />
            <SidePanelAddAiChatParticipantsPage />
          </ToastProvider>
        </MemoryRouter>
      </SidePanelPageComponentInstanceContext.Provider>
    </JotaiProvider>,
  );

  return userEvent.setup();
};

describe('SidePanelAddAiChatParticipantsPage', () => {
  beforeAll(() => {
    if (typeof window.PointerEvent === 'undefined') {
      Object.defineProperty(window, 'PointerEvent', { value: MouseEvent });
    }
  });

  beforeEach(() => {
    jest.resetAllMocks();
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  });

  it('falls back to Everyone when the workspace has no name', () => {
    jotaiStore.set(currentWorkspaceState.atom, null);
    renderPage();

    expect(
      screen.getByRole('checkbox', { name: 'Everyone' }),
    ).toBeInTheDocument();
  });

  it('selects only eligible members and waits for confirmation', async () => {
    const user = renderPage();
    const selectAll = screen.getByRole('checkbox', {
      name: 'Everyone in Twenty',
    });

    await user.click(screen.getByText('Jane Test'));
    expect(selectAll).toBePartiallyChecked();
    await user.click(screen.getByText('Everyone in Twenty'));
    expect(selectAll).toBeChecked();
    expect(mutate).not.toHaveBeenCalled();

    mutate.mockResolvedValueOnce({
      data: { addAgentChatThreadParticipants: members },
    });
    await user.click(screen.getByText('Add 3'));

    expect(mutate.mock.calls[0][0].variables.input).toEqual({
      threadId: 'thread',
      workspaceMemberIds: members,
    });
    expect(jotaiStore.get(thread)?.writerWorkspaceMemberIds).toEqual([
      'Writer',
      ...members,
    ]);
  });

  it('toggles only matching members and keeps hidden selections', async () => {
    const user = renderPage();
    const search = screen.getByPlaceholderText('Search members');

    await user.click(screen.getByText('Phil Test'));
    await user.type(search, 'ja');
    const selectResults = screen.getByRole('checkbox', {
      name: 'Select all results',
    });

    expect(selectResults).not.toBeChecked();
    await user.click(selectResults);
    expect(screen.getByText('Add 3')).toBeInTheDocument();
    await user.tab();
    expect(selectResults).toHaveFocus();
    await user.keyboard('[Space]');
    expect(screen.getByText('Add 1')).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, 'Phil');
    expect(
      screen.getByRole('button', { name: /Phil Test/, pressed: true }),
    ).toBeVisible();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.type(search, 'x');
    expect(screen.getByText('No members to add')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('keeps the successful batch when the next request fails', async () => {
    const firstBatch = Array.from(
      { length: AGENT_CHAT_THREAD_PARTICIPANTS_ADD_MAX_COUNT },
      (_, index) => `Member ${index}`,
    );
    const user = renderPage([...firstBatch, 'Last']);
    mutate
      .mockResolvedValueOnce({
        data: { addAgentChatThreadParticipants: firstBatch },
      })
      .mockRejectedValueOnce(new Error('Failed to add participants'));

    await user.click(screen.getByText('Everyone in Twenty'));
    await user.click(screen.getByText(`Add ${firstBatch.length + 1}`));

    expect(
      mutate.mock.calls.map(
        ([request]) => request.variables.input.workspaceMemberIds,
      ),
    ).toEqual([firstBatch, ['Last']]);
    expect(jotaiStore.get(thread)?.writerWorkspaceMemberIds).toEqual([
      'Writer',
      ...firstBatch,
    ]);
    expect(
      await screen.findByText('Some members could not be added.'),
    ).toBeVisible();
  });
});
