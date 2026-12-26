import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

import { SettingsRoleSettingsPages } from '~/pages/settings/members/roles/SettingsRoleSettingsPages';

const GUEST_ROLE_ID = '7e1d1fc4-e9b2-4376-b052-0ddc77428863';
const ADMIN_ROLE_ID = '5722c41f-6ed1-42e7-a61c-525a377d4a83';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/Roles/SettingsRoleSettingsPages',
  component: SettingsRoleSettingsPages,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/members/roles/:roleId/settings-pages',
    routeParams: { ':roleId': GUEST_ROLE_ID },
  },
  parameters: {
    msw: graphqlMocks,
  },
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);

    return () => {
      jotaiStore.set(currentWorkspaceState.atom, null);
    };
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsRoleSettingsPages>;

export const AllSettingsPagesSwitch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const allSettingsPages = await canvas.findByRole(
      'switch',
      { name: 'All settings pages' },
      { timeout: 5000 },
    );
    const workspace = await canvas.findByRole('checkbox', {
      name: 'Workspace',
    });

    await expect(allSettingsPages).not.toBeChecked();
    await expect(workspace).not.toBeChecked();
    // The draft is seeded from the saved role after the first render
    await waitFor(() =>
      expect(workspace).not.toHaveAttribute('aria-disabled', 'true'),
    );

    await userEvent.click(allSettingsPages);

    await expect(allSettingsPages).toBeChecked();
    await expect(workspace).toBeChecked();
    await expect(workspace).toHaveAttribute('aria-disabled', 'true');
  },
};

export const ReadOnly: Story = {
  args: {
    routeParams: { ':roleId': ADMIN_ROLE_ID },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole(
        'switch',
        { name: 'All settings pages' },
        { timeout: 5000 },
      ),
    ).toHaveAttribute('aria-disabled', 'true');
    await expect(
      await canvas.findByRole('checkbox', { name: 'Workspace' }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
};
