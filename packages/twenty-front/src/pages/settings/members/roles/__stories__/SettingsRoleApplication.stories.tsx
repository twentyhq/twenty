import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { GET_PERMISSION_FLAGS } from '@/settings/roles/graphql/queries/getPermissionFlagsQuery';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';
import { mockedApolloClient } from '~/testing/mockedApolloClient';
import { getOperationName } from '~/utils/getOperationName';

import { SettingsRoleApplication } from '~/pages/settings/members/roles/SettingsRoleApplication';

const GUEST_ROLE_ID = '7e1d1fc4-e9b2-4376-b052-0ddc77428863';
const NOTIFICATIONS_APPLICATION_ID = '4f5c3a1e-9d1b-4c55-9a8e-0b8f1c1d2e3f';

const NOTIFICATIONS_APPLICATION = {
  id: NOTIFICATIONS_APPLICATION_ID,
  name: 'Notifications',
  description: null,
  universalIdentifier: NOTIFICATIONS_APPLICATION_ID,
  logoUrl: null,
  createdAt: '2024-01-01T00:00:00.000Z',
  runHealthCheckOnUserPreferences: false,
};

const NOTIFICATIONS_PERMISSION_FLAG = {
  __typename: 'PermissionFlag',
  id: 'send-notification',
  universalIdentifier: '9b0f5c8e-2d6a-4f1b-8c3e-7a5d4e2f1b0c',
  applicationId: NOTIFICATIONS_APPLICATION_ID,
  key: 'APP_SEND_NOTIFICATION',
  label: 'Send notification',
  description: 'Send a notification to a member',
  icon: null,
  permissionType: 'tool',
  isRelevantForUsers: true,
  isRelevantForAgents: true,
  isRelevantForApiKeys: true,
  position: 0,
};

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/Roles/SettingsRoleApplication',
  component: SettingsRoleApplication,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/members/roles/:roleId/application/:applicationId',
    routeParams: {
      ':roleId': GUEST_ROLE_ID,
      ':applicationId': NOTIFICATIONS_APPLICATION_ID,
    },
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query(getOperationName(GET_PERMISSION_FLAGS) ?? '', () =>
          HttpResponse.json({
            data: { getPermissionFlags: [NOTIFICATIONS_PERMISSION_FLAG] },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      installedApplications: [
        ...mockCurrentWorkspace.installedApplications,
        NOTIFICATIONS_APPLICATION,
      ],
    });

    return () => {
      jotaiStore.set(currentWorkspaceState.atom, null);
    };
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsRoleApplication>;

export const CanUseAndAllPermissions: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const canUse = await canvas.findByRole(
      'switch',
      { name: 'Can use Notifications' },
      { timeout: 5000 },
    );
    const allPermissions = canvas.getByRole('switch', {
      name: 'All permissions',
    });
    const sendNotification = canvas.getByRole('checkbox', {
      name: 'Send notification',
    });

    await waitFor(() =>
      expect(canUse).not.toHaveAttribute('aria-disabled', 'true'),
    );
    await expect(canUse).not.toBeChecked();
    await expect(allPermissions).toHaveAttribute('aria-disabled', 'true');
    await expect(sendNotification).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(canUse);

    await expect(canUse).toBeChecked();
    await expect(allPermissions).not.toHaveAttribute('aria-disabled', 'true');
    await expect(sendNotification).not.toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(allPermissions);

    await expect(sendNotification).toBeChecked();
    await expect(sendNotification).toHaveAttribute('aria-disabled', 'true');
  },
};

export const WorkspaceCustomApplication: Story = {
  args: {
    routeParams: {
      ':roleId': GUEST_ROLE_ID,
      ':applicationId': mockCurrentWorkspace.workspaceCustomApplicationId ?? '',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const canUse = await canvas.findByRole(
      'switch',
      { name: /^Can use / },
      { timeout: 5000 },
    );

    await expect(canUse).toBeChecked();
    await expect(canUse).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByText('Always available')).toBeVisible();
    await expect(
      canvas.queryByRole('checkbox', { name: 'Send notification' }),
    ).not.toBeInTheDocument();
  },
};
