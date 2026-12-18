import { MockedProvider } from '@apollo/client/testing/react';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { IconButton } from 'twenty-ui/components/input';
import { IconDotsVertical } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { NavigationDrawerInboxChannelNavigation } from '@/inbox/components/NavigationDrawerInboxChannelNavigation';
import { NAVIGATION_DRAWER_CONSTRAINTS } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerConstraints';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { InboxAttentionLevel } from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const StyledNavigation = styled.div`
  background: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  padding: ${themeCssVariables.spacing[2]};
  width: ${NAVIGATION_DRAWER_CONSTRAINTS.default}px;
`;

const INACCESSIBLE_CHANNEL_LABEL_PATTERN = /^Sales\s*·\s*Not open to you$/;

const onOptions = fn();

const CHANNEL_OPTIONS = (
  <IconButton aria-label="Channel options" onClick={onOptions} size="sm">
    <IconDotsVertical />
  </IconButton>
);

const meta = {
  title: 'Modules/AI/NavigationDrawerAiChatChannelNavigation',
  component: NavigationDrawerInboxChannelNavigation,
  decorators: [
    (Story) => (
      <MockedProvider>
        <StyledNavigation>
          <Story />
        </StyledNavigation>
      </MockedProvider>
    ),
    ToastDecorator,
    IconsProviderDecorator,
    ComponentWithRouterDecorator,
  ],
  beforeEach: () => {
    jotaiStore.set(isNavigationDrawerExpandedState.atom, true);
    return () => {
      jotaiStore.set(isNavigationDrawerExpandedState.atom, true);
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
    isActive: true,
  },
} satisfies Meta<typeof NavigationDrawerInboxChannelNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const channel = canvas.getByRole('button', { name: 'Sales' });

    await expect(channel).toHaveAttribute('aria-current', 'true');
    await expect(channel).not.toHaveAttribute('aria-expanded');
    await expect(
      canvas.queryByRole('button', { name: 'Open' }),
    ).not.toBeInTheDocument();
  },
};

export const KeyboardAndOptions: Story = {
  args: { isActive: false, rightOptions: CHANNEL_OPTIONS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Sales' })).toHaveFocus();
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Channel options' }),
    ).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(onOptions).toHaveBeenCalledTimes(1);
  },
};

export const CollapsedDrawer: Story = {
  beforeEach: () => {
    jotaiStore.set(isNavigationDrawerExpandedState.atom, false);
  },
  play: Open.play,
};

export const NeedsAttention: Story = {
  args: { attention: { count: 2, level: InboxAttentionLevel.RED } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', {
        name: /^Sales\s*, unread\s*·\s*Needs your attention$/,
      }),
    ).toBeVisible();
  },
};

export const Inaccessible: Story = {
  args: {
    channel: { ...meta.args.channel, isAccessible: false },
    isActive: false,
    rightOptions: CHANNEL_OPTIONS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.queryByRole('button', {
        name: INACCESSIBLE_CHANNEL_LABEL_PATTERN,
      }),
    ).not.toBeInTheDocument();
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Channel options' }),
    ).toHaveFocus();
  },
};
