import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { INBOX_ATTENTION_LEVEL } from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';

import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const meta = {
  title: 'Modules/AI/NavigationDrawerInboxDirectMessageItem',
  component: NavigationDrawerInboxDirectMessageItem,
  decorators: [ComponentDecorator, MemoryRouterDecorator],
  args: {
    directMessage: {
      threadId: 'direct-message-thread',
      peer: {
        workspaceMemberId: 'peer-member',
        name: 'Ada Lovelace',
        avatarUrl: null,
      },
      isUnread: false,
    },
    attentionLevel: INBOX_ATTENTION_LEVEL.NONE,
    isActive: false,
    onSelect: fn(),
  },
} satisfies Meta<typeof NavigationDrawerInboxDirectMessageItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NeedsAttention: Story = {
  args: { attentionLevel: INBOX_ATTENTION_LEVEL.RED },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', {
        name: /^Ada Lovelace\s*·\s*Needs your attention$/,
      }),
    ).toBeVisible();
  },
};

export const HasUpdates: Story = {
  args: { attentionLevel: INBOX_ATTENTION_LEVEL.GRAY },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', { name: /^Ada Lovelace\s*·\s*Has updates$/ }),
    ).toBeVisible();
  },
};

export const NoAttention: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', { name: 'Ada Lovelace' }),
    ).toBeVisible();
  },
};
