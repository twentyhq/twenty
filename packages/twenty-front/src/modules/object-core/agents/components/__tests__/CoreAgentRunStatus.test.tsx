import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import {
  type CurrentWorkspaceMember,
  currentWorkspaceMemberState,
} from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { CoreAgentRunStatus } from '@/object-core/agents/components/CoreAgentRunStatus';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { AgentTurnStatus } from '~/generated-metadata/graphql';

const renderWaitingRun = ({
  waitingForWorkspaceMemberId = null,
  waitingForInboxChannelId = null,
}: {
  waitingForWorkspaceMemberId?: string | null;
  waitingForInboxChannelId?: string | null;
}) => {
  const store = createStore();

  store.set(currentWorkspaceMemberState.atom, {
    id: 'member-tim',
  } as CurrentWorkspaceMember);
  store.set(currentWorkspaceMembersState.atom, [
    {
      id: 'member-jane',
      name: { firstName: 'Jane', lastName: 'Austen' },
      userEmail: 'jane@apple.dev',
    },
  ] as PartialWorkspaceMember[]);
  store.set(aiChatChannelsState.atom, [
    { id: 'channel-sales', name: 'Sales', isAccessible: true } as AiChatChannel,
  ]);

  render(
    <JotaiProvider store={store}>
      <I18nProvider i18n={i18n}>
        <CoreAgentRunStatus
          run={{
            status: AgentTurnStatus.WAITING_FOR_INPUT,
            waitingForWorkspaceMemberId,
            waitingForInboxChannelId,
          }}
        />
      </I18nProvider>
    </JotaiProvider>,
  );
};

describe('CoreAgentRunStatus', () => {
  it('names the member a run is waiting for', () => {
    renderWaitingRun({ waitingForWorkspaceMemberId: 'member-jane' });

    expect(screen.getByText('Waiting for Jane Austen')).toBeVisible();
  });

  it('says a run is waiting for you', () => {
    renderWaitingRun({ waitingForWorkspaceMemberId: 'member-tim' });

    expect(screen.getByText('Waiting for you')).toBeVisible();
  });

  it('names the channel a run is waiting for', () => {
    renderWaitingRun({ waitingForInboxChannelId: 'channel-sales' });

    expect(screen.getByText('Waiting for Sales')).toBeVisible();
  });

  it('names nobody when the run waits for something else, or for someone unknown', () => {
    renderWaitingRun({});
    renderWaitingRun({ waitingForInboxChannelId: 'channel-private' });

    expect(screen.getAllByText('Waiting')).toHaveLength(2);
  });
});
