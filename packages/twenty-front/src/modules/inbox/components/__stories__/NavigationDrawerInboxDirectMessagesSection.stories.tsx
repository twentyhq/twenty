import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { InboxDirectMessagePresentationExample } from '@/inbox/components/__stories__/InboxDirectMessagePresentationExample';
import { INBOX_DIRECT_MESSAGE_PRESENTATION_FIXTURE } from '@/inbox/components/__stories__/inboxDirectMessagePresentationFixture';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const meta = {
  title: 'Modules/AI/NavigationDrawerInboxDirectMessagesSection',
  component: InboxDirectMessagePresentationExample,
  decorators: [ComponentDecorator, MemoryRouterDecorator],
  args: {
    onSelectThread: fn(),
    onSelectSuggestedMember: fn(),
    onNewDirectMessage: fn(),
  },
} satisfies Meta<typeof InboxDirectMessagePresentationExample>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SidebarSelectionAndCollapse: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const anna = canvas.getByRole('button', { name: 'Anna' });
    const felix = canvas.getByRole('button', { name: /Felix\s*, unread/ });
    const sectionTitle = canvas.getByText('Direct messages');

    await expect(anna).toHaveAttribute('aria-current', 'true');
    await expect(
      canvas.getByRole('button', { name: /Alice\s*, unread/ }),
    ).toBeVisible();

    felix.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelectThread).toHaveBeenCalledTimes(1);
    await expect(args.onSelectThread).toHaveBeenCalledWith('dm-felix');
    await expect(felix).toHaveAttribute('aria-current', 'true');
    await expect(anna).not.toHaveAttribute('aria-current');

    await userEvent.click(sectionTitle);
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Anna' }),
      ).not.toBeInTheDocument(),
    );

    await userEvent.click(sectionTitle);
    await expect(
      await canvas.findByRole('button', { name: /Felix\s*, unread/ }),
    ).toHaveAttribute('aria-current', 'true');
    await expect(args.onSelectThread).toHaveBeenCalledTimes(1);
  },
};

export const ShowMoreDirectMessages: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.queryByRole('button', { name: 'Lucas' }),
    ).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: 'Show more' }));
    await expect(
      await canvas.findByRole('button', { name: 'Lucas' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Former member' }),
    ).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Show less' }));
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Lucas' }),
      ).not.toBeInTheDocument(),
    );
  },
};

export const Presence: Story = {
  args: { onlineWorkspaceMemberIds: ['anna', 'felix', 'alice'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findAllByRole('img', { name: 'Online' }),
    ).toHaveLength(3);
    await expect(
      canvas.getAllByRole('img', { name: 'Offline' }).length,
    ).toBeGreaterThan(0);
  },
};

export const SuggestedMembers: Story = {
  args: {
    directMessages:
      INBOX_DIRECT_MESSAGE_PRESENTATION_FIXTURE.directMessages.slice(0, 2),
    suggestedMembers: [
      { workspaceMemberId: 'nora', name: 'Nora' },
      { workspaceMemberId: 'sam', name: 'Sam' },
      { workspaceMemberId: 'yuki', name: 'Yuki' },
    ],
    onlineWorkspaceMemberIds: ['nora'],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('button', { name: /Nora$/ })).toBeVisible();
    await expect(
      await canvas.findAllByRole('img', { name: 'Online' }),
    ).toHaveLength(1);
    await expect(canvas.getByRole('button', { name: /Yuki$/ })).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Show more' }),
    ).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: /Sam$/ }));
    await expect(args.onSelectSuggestedMember).toHaveBeenCalledTimes(1);
    await expect(args.onSelectSuggestedMember).toHaveBeenCalledWith('sam');
    await expect(args.onSelectThread).not.toHaveBeenCalled();
  },
};

export const NewDirectMessageButton: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: 'New direct message' }),
    );
    await expect(args.onNewDirectMessage).toHaveBeenCalledTimes(1);
  },
};
