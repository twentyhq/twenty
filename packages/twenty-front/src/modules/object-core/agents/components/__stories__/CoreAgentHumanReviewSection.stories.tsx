import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { expect, screen, userEvent, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { CoreAgentHumanReviewSection } from '@/object-core/agents/components/CoreAgentHumanReviewSection';
import { coreAgentDraftFamilyState } from '@/object-core/agents/states/coreAgentDraftFamilyState';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const CHANNEL_ID = '20202020-3f0c-4f0e-9f5e-1c5b7a2d4e10';

const REVIEW_BY_MEMBER: AgentHumanReview = {
  reviewer: {
    type: 'WORKSPACE_MEMBER',
    workspaceMemberId: mockedWorkspaceMemberData.id,
  },
  instructions: 'Before emailing a customer',
};

const buildAgent = (humanReview: AgentHumanReview | null): CoreAgent => ({
  __typename: 'Agent',
  id: 'agent-1',
  universalIdentifier: 'agent-universal-identifier-1',
  name: 'leadQualifier',
  label: 'Lead qualifier',
  description: null,
  icon: null,
  avatarColor: null,
  avatarShape: null,
  avatarFace: null,
  prompt: 'Qualify leads',
  modelId: 'workspace-default-model',
  responseFormat: null,
  roleId: null,
  modelConfiguration: null,
  humanReview,
  applicationId: null,
  isSystem: false,
  isActive: true,
  isPrivate: false,
  callerPermissions: {
    __typename: 'AgentCallerPermissions',
    canUpdate: true,
    canDelete: true,
    canRun: true,
    canShare: true,
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const meta: Meta<typeof CoreAgentHumanReviewSection> = {
  title: 'Modules/ObjectCore/Agents/CoreAgentHumanReviewSection',
  component: CoreAgentHumanReviewSection,
  decorators: [ComponentDecorator, RootDecorator],
  args: { agent: buildAgent(REVIEW_BY_MEMBER), isReadOnly: false },
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
    ]);
    jotaiStore.set(aiChatChannelsState.atom, [
      {
        __typename: 'AgentChatChannel',
        id: CHANNEL_ID,
        name: 'Sales',
        isAccessible: true,
        applicationId: '20202020-3f0c-4f0e-9f5e-1c5b7a2d4e11',
        position: 0,
        roleIds: [],
      },
    ]);
    jotaiStore.set(coreAgentDraftFamilyState.atomFamily('agent-1'), undefined);
  },
};

export default meta;

type Story = StoryObj<typeof CoreAgentHumanReviewSection>;

export const PickChannel: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('Charles Test'));
    await userEvent.click(await screen.findByText('Sales'));

    expect(await canvas.findByText('Sales · Channel')).toBeVisible();
    expect(
      canvas.getByDisplayValue('Before emailing a customer'),
    ).toBeVisible();
  },
};

export const RemoveReviewer: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('Charles Test'));
    await userEvent.click(
      await screen.findByText('No one, the agent never asks'),
    );

    expect(
      await canvas.findByText('No one, the agent never asks'),
    ).toBeVisible();
    expect(canvas.queryByText('When to ask')).not.toBeInTheDocument();
  },
};

export const ReviewerNotAvailable: Story = {
  args: {
    agent: buildAgent({
      reviewer: {
        type: 'WORKSPACE_MEMBER',
        workspaceMemberId: '20202020-0000-4000-8000-000000000000',
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Reviewer not available')).toBeVisible();
  },
};
