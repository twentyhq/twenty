import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type AgentHumanReview } from 'twenty-shared/ai';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { CoreAgentHumanReviewSection } from '@/object-core/agents/components/CoreAgentHumanReviewSection';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

const janeReview: AgentHumanReview = {
  reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: 'member-jane' },
};

const renderSection = (humanReview: AgentHumanReview | null) => {
  const store = createStore();
  const onChange = jest.fn();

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
        <CoreAgentHumanReviewSection
          humanReview={humanReview}
          onChange={onChange}
          isReadOnly={false}
        />
      </I18nProvider>
    </JotaiProvider>,
  );

  return { onChange };
};

describe('CoreAgentHumanReviewSection', () => {
  it('says an agent without a reviewer never asks, and hides when to ask', () => {
    renderSection(null);

    expect(screen.getByText('No one, the agent never asks')).toBeVisible();
    expect(screen.queryByLabelText('When to ask')).not.toBeInTheDocument();
  });

  it('picks a channel as the reviewer and keeps when to ask', async () => {
    const { onChange } = renderSection({
      ...janeReview,
      instructions: 'Before emailing',
    });

    await userEvent.click(screen.getByText('Jane Austen'));
    await userEvent.click(await screen.findByText('Sales'));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      reviewer: { type: 'INBOX_CHANNEL', inboxChannelId: 'channel-sales' },
      instructions: 'Before emailing',
    });
  });

  it('removes the reviewer', async () => {
    const { onChange } = renderSection(janeReview);

    await userEvent.click(screen.getByText('Jane Austen'));
    await userEvent.click(
      await screen.findByText('No one, the agent never asks'),
    );

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('shows that a reviewer who left is not available', () => {
    renderSection({
      reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: 'gone' },
    });

    expect(screen.getByText('Reviewer not available')).toBeVisible();
  });
});
