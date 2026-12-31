import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { CoreAgentRunStatus } from '@/object-core/agents/components/CoreAgentRunStatus';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { AgentTurnStatus } from '~/generated-metadata/graphql';

const meta: Meta<typeof CoreAgentRunStatus> = {
  title: 'Modules/ObjectCore/Agents/CoreAgentRunStatus',
  component: CoreAgentRunStatus,
  decorators: [ComponentDecorator, RootDecorator],
  args: {
    status: AgentTurnStatus.WAITING_FOR_INPUT,
    waitingForWorkspaceMemberId: null,
    waitingForInboxChannelId: null,
  },
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceMemberState.atom, null);
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
    ]);
  },
};

export default meta;

type Story = StoryObj<typeof CoreAgentRunStatus>;

export const WaitingForMember: Story = {
  args: { waitingForWorkspaceMemberId: mockedWorkspaceMemberData.id },
  play: async ({ canvasElement }) => {
    expect(
      await within(canvasElement).findByText('Waiting for Charles Test'),
    ).toBeVisible();
  },
};

export const WaitingForNobodyKnown: Story = {
  play: async ({ canvasElement }) => {
    expect(await within(canvasElement).findByText('Waiting')).toBeVisible();
  },
};

export const Done: Story = {
  args: { status: AgentTurnStatus.COMPLETED },
  play: async ({ canvasElement }) => {
    expect(await within(canvasElement).findByText('Done')).toBeVisible();
  },
};
