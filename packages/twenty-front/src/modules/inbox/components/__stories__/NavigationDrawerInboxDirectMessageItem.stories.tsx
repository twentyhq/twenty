import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { InboxAttentionLevel } from '~/generated-metadata/graphql';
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
    attention: { count: 0, level: InboxAttentionLevel.NONE },
    isActive: false,
    onSelect: fn(),
  },
} satisfies Meta<typeof NavigationDrawerInboxDirectMessageItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NeedsAttention: Story = {
  args: { attention: { count: 3, level: InboxAttentionLevel.RED } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', {
        name: /^Ada Lovelace\s*·\s*Needs your attention · 3$/,
      }),
    ).toBeVisible();
    await expect(canvas.getByText('3')).toHaveAttribute(
      'data-badge-color',
      'red',
    );
  },
};

export const HasUpdates: Story = {
  args: { attention: { count: 2, level: InboxAttentionLevel.GRAY } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', {
        name: /^Ada Lovelace\s*·\s*Has updates · 2$/,
      }),
    ).toBeVisible();
    await expect(canvas.getByText('2')).toHaveAttribute(
      'data-badge-color',
      'tertiary',
    );
  },
};

export const NeedsAttentionWithoutUnreadMessages: Story = {
  args: { attention: { count: 0, level: InboxAttentionLevel.RED } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', {
        name: /^Ada Lovelace\s*·\s*Needs your attention$/,
      }),
    ).toBeVisible();
    await expect(canvas.queryByText('0')).not.toBeInTheDocument();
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
