import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type ComponentProps } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { IconButton } from 'twenty-ui/components/input';
import { IconDotsVertical } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { NavigationDrawerInboxChannelNavigation } from '@/inbox/components/NavigationDrawerInboxChannelNavigation';
import { type InboxChannelView } from '@/inbox/types/InboxChannelView';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { setInboxSelectedChannelView } from '@/inbox/testing/setInboxSelectedChannelView';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { NAVIGATION_DRAWER_CONSTRAINTS } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerConstraints';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';
import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';
import { InboxAttentionLevel } from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';

const StyledNavigation = styled.div`
  background: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  padding: ${themeCssVariables.spacing[2]};
  width: ${NAVIGATION_DRAWER_CONSTRAINTS.default}px;
`;

const OPEN_VIEW: InboxChannelView = {
  channelId: 'sales',
  channelStatus: InboxChannelThreadStatus.OPEN,
  assignment: InboxChannelAssignmentFilter.ANY,
  filter: InboxChannelThreadFilter.ANY,
};

const OPEN_CHANNEL_LABEL_PATTERN = /^Open$/;
const INACCESSIBLE_CHANNEL_LABEL_PATTERN = /^Sales\s*·\s*Not open to you$/;

const onOptions = fn();

const CHANNEL_OPTIONS = (
  <IconButton aria-label="Channel options" onClick={onOptions} size="sm">
    <IconDotsVertical />
  </IconButton>
);

const ChannelNavigationStory = ({
  channel,
  summary,
  attention,
  rightOptions,
}: Pick<
  ComponentProps<typeof NavigationDrawerInboxChannelNavigation>,
  'channel' | 'summary' | 'attention' | 'rightOptions'
>) => {
  const channelView = useAtomStateValue(inboxSelectedChannelViewSelector);

  return (
    <StyledNavigation>
      <NavigationDrawerInboxChannelNavigation
        channel={channel}
        summary={summary}
        attention={attention}
        channelView={channelView}
        isActive={channelView?.channelId === channel.id}
        rightOptions={rightOptions}
      />
    </StyledNavigation>
  );
};

const meta = {
  title: 'Modules/AI/NavigationDrawerAiChatChannelNavigation',
  component: NavigationDrawerInboxChannelNavigation,
  decorators: [IconsProviderDecorator, ComponentWithRouterDecorator],
  render: ChannelNavigationStory,
  beforeEach: ({ args }) => {
    jotaiStore.set(isNavigationDrawerExpandedState.atom, true);
    setInboxSelectedChannelView(jotaiStore, args.channelView);

    return () => {
      jotaiStore.set(isNavigationDrawerExpandedState.atom, true);
      setInboxSelectedChannelView(jotaiStore, null);
    };
  },
  args: {
    channel: {
      id: 'sales',
      name: 'Sales',
      icon: 'IconBrandShopee',
      color: 'green',
      isAccessible: true,
      applicationId: 'workspace-custom-application-id',
      position: 1,
      roleIds: [],
    },
    summary: {
      openCount: 6,
      needsInputCount: 2,
      mentionedCount: 0,
      assignedCount: 0,
      unassignedCount: 0,
      assignedToMeCount: 1,
      snoozedCount: 0,
      doneCount: 0,
    },
    channelView: OPEN_VIEW,
    isActive: true,
  },
} satisfies Meta<typeof NavigationDrawerInboxChannelNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', { name: OPEN_CHANNEL_LABEL_PATTERN }),
    ).toHaveAttribute('aria-current', 'true');
    await expect(
      canvas.queryByRole('button', { name: /^Assigned\b/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Snoozed' }));
    await expect(jotaiStore.get(inboxSelectedChannelViewSelector.atom)).toEqual(
      {
        ...OPEN_VIEW,
        channelStatus: InboxChannelThreadStatus.SNOOZED,
      },
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Done' }));
    await expect(jotaiStore.get(inboxSelectedChannelViewSelector.atom)).toEqual(
      {
        ...OPEN_VIEW,
        channelStatus: InboxChannelThreadStatus.DONE,
      },
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Sales' }));
    await expect(
      canvas.queryByRole('button', { name: OPEN_CHANNEL_LABEL_PATTERN }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Sales' }));
    await expect(canvas.getByRole('button', { name: 'Done' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(jotaiStore.get(inboxSelectedChannelViewSelector.atom)).toEqual(
      {
        ...OPEN_VIEW,
        channelStatus: InboxChannelThreadStatus.DONE,
      },
    );
  },
};

export const Collapsed: Story = {
  args: { channelView: null, isActive: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const channel = canvas.getByRole('button', { name: 'Sales' });

    await expect(channel).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(channel);
    await expect(jotaiStore.get(inboxSelectedChannelViewSelector.atom)).toEqual(
      OPEN_VIEW,
    );
    await expect(channel).toHaveAttribute('aria-expanded', 'true');
  },
};

export const KeyboardAndOptions: Story = {
  args: {
    channelView: null,
    isActive: false,
    rightOptions: CHANNEL_OPTIONS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const channel = canvas.getByRole('button', { name: 'Sales' });

    await userEvent.tab();
    await expect(channel).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(channel).toHaveAttribute('aria-expanded', 'true');
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Channel options' }),
    ).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(onOptions).toHaveBeenCalledTimes(1);
    await expect(channel).toHaveAttribute('aria-expanded', 'true');
    await expect(jotaiStore.get(inboxSelectedChannelViewSelector.atom)).toEqual(
      OPEN_VIEW,
    );
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: OPEN_CHANNEL_LABEL_PATTERN }),
    ).toHaveFocus();
  },
};

export const NeedsInput: Story = {
  args: {
    channelView: {
      ...OPEN_VIEW,
      filter: InboxChannelThreadFilter.NEEDS_INPUT,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const openItem = canvas.getByRole('button', {
      name: OPEN_CHANNEL_LABEL_PATTERN,
    });

    await expect(openItem).toHaveAttribute('aria-current', 'true');
    await userEvent.click(openItem);
    await expect(jotaiStore.get(inboxSelectedChannelViewSelector.atom)).toEqual(
      OPEN_VIEW,
    );
  },
};

export const CollapsedDrawer: Story = {
  beforeEach: () => {
    jotaiStore.set(isNavigationDrawerExpandedState.atom, false);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const channel = canvas.getByRole('button', { name: 'Sales' });

    await expect(channel).toHaveAttribute('aria-current', 'true');
    await expect(channel).not.toHaveAttribute('aria-expanded');
    await expect(
      canvas.queryByRole('button', { name: OPEN_CHANNEL_LABEL_PATTERN }),
    ).not.toBeInTheDocument();
  },
};

export const SameViewKeepsCollapsed: Story = {
  render: (args) => (
    <>
      <ChannelNavigationStory channel={args.channel} summary={args.summary} />
      <Button
        onClick={() =>
          setInboxSelectedChannelView(jotaiStore, { ...OPEN_VIEW })
        }
      >
        Reselect view
      </Button>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const channel = canvas.getByRole('button', { name: 'Sales' });

    await userEvent.click(channel);
    await expect(channel).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Reselect view' }),
    );
    await expect(channel).toHaveAttribute('aria-expanded', 'false');
    await expect(
      canvas.queryByRole('button', { name: OPEN_CHANNEL_LABEL_PATTERN }),
    ).not.toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: {
    summary: {
      openCount: 0,
      needsInputCount: 0,
      mentionedCount: 0,
      assignedCount: 0,
      unassignedCount: 0,
      assignedToMeCount: 0,
      snoozedCount: 0,
      doneCount: 0,
    },
  },
};

export const NeedsAttention: Story = {
  args: {
    attention: { count: 2, level: InboxAttentionLevel.RED },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', {
        name: /^Sales\s*, unread\s*·\s*Needs your attention$/,
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: /^Open\s*, unread\s*·\s*2$/ }),
    ).toBeVisible();
    await expect(canvas.getByText('2')).toHaveAttribute(
      'data-badge-color',
      'red',
    );
  },
};

export const HasUpdates: Story = {
  args: {
    attention: { count: 3, level: InboxAttentionLevel.GRAY },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('button', {
        name: /^Sales\s*, unread\s*·\s*Has updates$/,
      }),
    ).toBeVisible();
    await expect(canvas.getByText('3')).toHaveAttribute(
      'data-badge-color',
      'tertiary',
    );
  },
};

export const Inaccessible: Story = {
  args: {
    channel: { ...meta.args.channel, isAccessible: false },
    channelView: null,
    isActive: false,
    summary: undefined,
    rightOptions: CHANNEL_OPTIONS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.queryByRole('button', {
        name: INACCESSIBLE_CHANNEL_LABEL_PATTERN,
      }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByText(/Not open to you/));
    await expect(
      jotaiStore.get(inboxSelectedChannelViewSelector.atom),
    ).toBeNull();
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Channel options' }),
    ).toHaveFocus();
    await expect(
      canvas.queryByRole('button', { name: 'Open' }),
    ).not.toBeInTheDocument();
  },
};

export const ReturnToTriage: Story = {
  args: { channelView: null, isActive: false },
  render: (args) => (
    <>
      <ChannelNavigationStory channel={args.channel} summary={args.summary} />
      <Button onClick={() => setInboxSelectedChannelView(jotaiStore, null)}>
        Open triage
      </Button>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const channel = canvas.getByRole('button', { name: 'Sales' });

    await userEvent.click(channel);
    await expect(channel).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Open triage' }));
    await expect(channel).toHaveAttribute('aria-expanded', 'false');
    await expect(
      canvas.queryByRole('button', { name: OPEN_CHANNEL_LABEL_PATTERN }),
    ).not.toBeInTheDocument();
  },
};
