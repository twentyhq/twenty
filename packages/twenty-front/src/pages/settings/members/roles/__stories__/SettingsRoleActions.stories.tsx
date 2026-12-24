import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

import { SettingsRoleActions } from '~/pages/settings/members/roles/SettingsRoleActions';

const GUEST_ROLE_ID = '7e1d1fc4-e9b2-4376-b052-0ddc77428863';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/Roles/SettingsRoleActions',
  component: SettingsRoleActions,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/members/roles/:roleId/actions',
    routeParams: { ':roleId': GUEST_ROLE_ID },
  },
  parameters: {
    msw: graphqlMocks,
  },
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsRoleActions>;

export const AllActionsSwitch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const allActions = await canvas.findByRole(
      'switch',
      { name: 'All actions' },
      { timeout: 5000 },
    );
    const toggleAll = canvas.getByRole('checkbox', {
      name: 'Toggle all permissions',
    });

    await expect(allActions).not.toBeChecked();
    // The draft is seeded from the saved role after the first render
    await waitFor(() =>
      expect(toggleAll).not.toHaveAttribute('aria-disabled', 'true'),
    );

    await userEvent.click(allActions);

    await expect(allActions).toBeChecked();
    await expect(toggleAll).toBeChecked();
    await expect(toggleAll).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByText('Finish')).toBeVisible();
  },
};
