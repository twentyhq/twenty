import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { AiChatApprovalReviewDeck } from '@/ai-chat/tool-calls/components/AiChatApprovalReviewDeck';
import { RootDecorator } from '~/testing/decorators/RootDecorator';

const meta = {
  title: 'Modules/AI/AiChatApprovalReviewDeck',
  component: AiChatApprovalReviewDeck,
  decorators: [ComponentDecorator, RootDecorator],
  parameters: { container: { width: 728 } },
  args: {
    cards: [],
    activeIndex: 0,
    onRequestApproval: fn(),
    onDeny: fn(),
  },
} satisfies Meta<typeof AiChatApprovalReviewDeck>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('status')).toHaveTextContent(
      'No actions to review',
    );
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};
