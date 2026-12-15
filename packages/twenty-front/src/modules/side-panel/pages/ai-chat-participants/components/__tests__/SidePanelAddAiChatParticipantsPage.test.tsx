import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { AGENT_CHAT_THREAD_PARTICIPANTS_ADD_MAX_COUNT } from 'twenty-shared/ai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { SidePanelAddAiChatParticipantsPage } from '@/side-panel/pages/ai-chat-participants/components/SidePanelAddAiChatParticipantsPage';
import { aiChatParticipantsThreadIdComponentState } from '@/side-panel/states/aiChatParticipantsThreadIdComponentState';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mutate = jest.fn();
const enqueueToast = jest.fn();
const goBackFromSidePanel = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ mutate }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast }),
}));

jest.mock('@/side-panel/hooks/useSidePanelHistory', () => ({
  useSidePanelHistory: () => ({ goBackFromSidePanel }),
}));

const PAGE_ID = 'add-participants';
const THREAD_ID = 'thread';

const renderPage = (names = ['Jane', 'Jack', 'Phil']) => {
  jotaiStore.set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    id: 'Me',
  });
  jotaiStore.set(
    currentWorkspaceMembersState.atom,
    ['Me', 'Owner', 'Writer', ...names].map((id) => ({
      id,
      name: { firstName: id, lastName: 'Test' },
      userId: id,
      userEmail: `${id}@example.com`,
    })),
  );
  jotaiStore.set(recordStoreFamilyState.atomFamily(THREAD_ID), {
    __typename: 'AgentChatThread',
    id: THREAD_ID,
    workspaceMemberId: 'Owner',
    writerWorkspaceMemberIds: ['Writer'],
  });
  jotaiStore.set(
    aiChatParticipantsThreadIdComponentState.atomFamily({
      instanceId: PAGE_ID,
    }),
    THREAD_ID,
  );

  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <SidePanelPageComponentInstanceContext.Provider
          value={{ instanceId: PAGE_ID }}
        >
          <MemoryRouter>
            <SidePanelAddAiChatParticipantsPage />
          </MemoryRouter>
        </SidePanelPageComponentInstanceContext.Provider>
      </I18nProvider>
    </JotaiProvider>,
  );

  return userEvent.setup();
};

describe('SidePanelAddAiChatParticipantsPage', () => {
  beforeEach(() => {
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
    jest.resetAllMocks();
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      displayName: 'Acme',
    });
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
      name: 'Everyone in Acme',
    });

    expect(screen.queryByText('Workspace members')).not.toBeInTheDocument();
    expect(screen.getByRole('separator')).toBeInTheDocument();

    await user.click(screen.getByText('Jane Test'));
    expect(selectAll).toBePartiallyChecked();
    await user.click(screen.getByText('Everyone in Acme'));
    expect(selectAll).toBeChecked();
    expect(mutate).not.toHaveBeenCalled();

    mutate.mockResolvedValueOnce({
      data: { addAgentChatThreadParticipants: ['Jane', 'Jack', 'Phil'] },
    });
    await user.click(screen.getByText('Add 3'));

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            threadId: THREAD_ID,
            workspaceMemberIds: ['Jane', 'Jack', 'Phil'],
          },
        },
      }),
    );
    expect(goBackFromSidePanel).toHaveBeenCalled();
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
    expect(screen.getByRole('button', { name: /Phil Test/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.type(search, 'Phil');
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    await user.clear(search);
    await user.type(search, 'none');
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

    await user.click(screen.getByText('Everyone in Acme'));
    await user.click(screen.getByText(`Add ${firstBatch.length + 1}`));

    expect(mutate).toHaveBeenCalledTimes(2);
    expect(mutate.mock.calls[0][0].variables.input.workspaceMemberIds).toEqual(
      firstBatch,
    );
    expect(mutate.mock.calls[1][0].variables.input.workspaceMemberIds).toEqual([
      'Last',
    ]);
    expect(
      jotaiStore.get(recordStoreFamilyState.atomFamily(THREAD_ID))
        ?.writerWorkspaceMemberIds,
    ).toEqual(['Writer', ...firstBatch]);
    expect(enqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'warning' }),
    );
  });
});
