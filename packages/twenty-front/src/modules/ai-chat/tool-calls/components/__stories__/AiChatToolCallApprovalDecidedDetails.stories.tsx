import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';

import { AiChatToolCallApprovalDecidedDetails } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalDecidedDetails';
import { RootDecorator } from '~/testing/decorators/RootDecorator';

const APP_TOOL_PROPOSAL: ProposedToolCall = {
  toolName: 'decline_booking',
  toolLabel: 'Decline booking',
  summary: 'Decline the intro call with Ada',
  arguments: { bookingId: 'booking-1' },
  template: 'generic',
};

const meta: Meta<typeof AiChatToolCallApprovalDecidedDetails> = {
  title: 'Modules/AI/AiChatToolCallApprovalDecidedDetails',
  component: AiChatToolCallApprovalDecidedDetails,
  decorators: [RootDecorator, ComponentDecorator],
  parameters: {
    container: { width: 600 },
  },
  args: {
    toolCallId: 'decided-call',
  },
};

export default meta;
type Story = StoryObj<typeof AiChatToolCallApprovalDecidedDetails>;

export const Rejected: Story = {
  args: {
    result: {
      status: 'rejected',
      feedback: 'Wait for the signed quote',
      proposal: APP_TOOL_PROPOSAL,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Rejected')).toBeVisible();
    await expect(
      canvas.getByText('Feedback: Wait for the signed quote'),
    ).toBeVisible();
    await expect(
      canvas.getByRole('textbox', { name: 'Arguments' }),
    ).toHaveValue(JSON.stringify(APP_TOOL_PROPOSAL.arguments, null, 2));
  },
};

export const Approved: Story = {
  args: {
    result: { status: 'approved', proposal: APP_TOOL_PROPOSAL },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Approved')).toBeVisible();
  },
};

export const Failed: Story = {
  args: {
    result: {
      status: 'failed',
      error: 'Booking service unavailable',
      proposal: APP_TOOL_PROPOSAL,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Approved')).toBeVisible();
    await expect(canvas.getByText('Booking service unavailable')).toBeVisible();
  },
};

export const Conflict: Story = {
  args: {
    result: { status: 'conflict', proposal: APP_TOOL_PROPOSAL },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Approved')).toBeVisible();
    await expect(
      canvas.getByText(
        'The record changed since it was proposed, so nothing was run.',
      ),
    ).toBeVisible();
  },
};
