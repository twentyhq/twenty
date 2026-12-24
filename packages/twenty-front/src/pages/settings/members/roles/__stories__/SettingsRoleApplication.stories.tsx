import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { FIND_ONE_APPLICATION_CONTENT } from '@/applications/graphql/queries/findOneApplicationContent';
import { APPLICATION_CONTENT_TYPES } from '@/settings/applications/constants/ApplicationContentTypes';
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

const buildContentItem = ({ id, label }: { id: string; label: string }) => ({
  __typename: 'ApplicationContentItem',
  id,
  universalIdentifier: id,
  label,
  icon: null,
  color: null,
  description: null,
  objectUniversalIdentifier: null,
  parentLabel: null,
  parentUniversalIdentifier: null,
  fieldUniversalIdentifier: null,
  tag: 'TOOL',
  count: null,
  position: null,
  timeoutSeconds: null,
});

const NOTIFICATIONS_CONTENT = {
  __typename: 'ApplicationContent',
  ...Object.fromEntries(
    APPLICATION_CONTENT_TYPES.map((contentType) => [contentType, []]),
  ),
  logicFunctions: [
    buildContentItem({
      id: 'send-notification-function',
      label: 'Send notification',
    }),
    buildContentItem({
      id: 'list-notifications-function',
      label: 'List notifications',
    }),
  ],
  skills: [
    buildContentItem({ id: 'notify-skill', label: 'Notify a teammate' }),
  ],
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
        graphql.query(
          getOperationName(FIND_ONE_APPLICATION_CONTENT) ?? '',
          ({ variables }) =>
            HttpResponse.json({
              data: {
                findOneApplication: {
                  __typename: 'Application',
                  id: variables.id,
                  universalIdentifier: variables.id,
                  name: 'Notifications',
                  logoUrl: null,
                  content: NOTIFICATIONS_CONTENT,
                },
              },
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
    const allPermissions = await canvas.findByRole('switch', {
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
    await expect(allPermissions).toBeChecked();
    await expect(sendNotification).toBeChecked();
    await expect(sendNotification).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(allPermissions);

    await expect(allPermissions).not.toBeChecked();
    await expect(sendNotification).not.toHaveAttribute('aria-disabled', 'true');
  },
};

export const WhatItRuns: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      'Notifications adds 2 logic functions and 1 skill',
      undefined,
      { timeout: 5000 },
    );
    await canvas.findByText('What it runs');
    await canvas.findByText('Send notification, List notifications');
    await canvas.findByText('Notify a teammate');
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

    await waitFor(() =>
      expect(canUse).not.toHaveAttribute('aria-disabled', 'true'),
    );
    await expect(canUse).not.toBeChecked();

    await userEvent.click(canUse);

    await expect(canUse).toBeChecked();
    await expect(
      canvas.queryByRole('switch', { name: 'All permissions' }),
    ).not.toBeInTheDocument();
  },
};
