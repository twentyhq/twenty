import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { SettingsApplicationProviderConnections } from '@/settings/applications/components/SettingsApplicationProviderConnections';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import {
  ApplicationHealthStatus,
  type RunConnectionChecksMutation,
  type RunConnectionChecksMutationVariables,
} from '~/generated-metadata/graphql';

const APPLICATION_ID = '20202020-6a7b-4c3d-8e4f-000000000101';
const INSTALL_URL = 'https://github.com/apps/twenty/installations/new';

const buildConnection = ({
  id,
  handle,
}: {
  id: string;
  handle: string;
}): ConnectedAccount => ({
  __typename: 'ConnectedAccount',
  id,
  handle,
  name: handle,
  provider: ConnectedAccountProvider.APP,
  authFailedAt: null,
  authFailedReason: null,
  archivedAt: null,
  scopes: null,
  handleAliases: null,
  lastSignedInAt: null,
  userWorkspaceId: '20202020-9e3b-46d4-a556-88b9ddc2b035',
  connectionProviderId: '20202020-6a7b-4c3d-8e4f-000000000102',
  applicationId: APPLICATION_ID,
  scope: 'USER',
  lastCredentialsRefreshedAt: null,
  connectionParameters: null,
  createdAt: '2026-11-28T00:00:00.000Z',
  updatedAt: '2026-11-28T00:00:00.000Z',
  messageChannels: [],
  calendarChannels: [],
});

const NOT_INSTALLED_CONNECTION = buildConnection({
  id: '20202020-6a7b-4c3d-8e4f-000000000111',
  handle: 'not-installed',
});
const REVOKED_CONNECTION = buildConnection({
  id: '20202020-6a7b-4c3d-8e4f-000000000112',
  handle: 'revoked',
});
const HEALTHY_CONNECTION = buildConnection({
  id: '20202020-6a7b-4c3d-8e4f-000000000113',
  handle: 'healthy',
});

const CHECK_RESULT_BY_CONNECTION_ID: Record<
  string,
  RunConnectionChecksMutation['runConnectionChecks'][number]['result']
> = {
  [NOT_INSTALLED_CONNECTION.id]: {
    __typename: 'ApplicationHealthCheckResult',
    status: ApplicationHealthStatus.WARNING,
    title: 'GitHub is not installed on any of your accounts',
    description: 'Install the app where Twenty should reach repositories.',
    action: {
      __typename: 'ApplicationHealthCheckAction',
      label: 'Install on GitHub',
      location: INSTALL_URL,
    },
  },
  [REVOKED_CONNECTION.id]: {
    __typename: 'ApplicationHealthCheckResult',
    status: ApplicationHealthStatus.ERROR,
    title: 'Your organization revoked access to GitHub',
    description: null,
    action: null,
  },
  [HEALTHY_CONNECTION.id]: {
    __typename: 'ApplicationHealthCheckResult',
    status: ApplicationHealthStatus.OK,
    title: null,
    description: null,
    action: null,
  },
};

const runConnectionChecksRequest = fn();

const meta: Meta<typeof SettingsApplicationProviderConnections> = {
  title: 'Modules/Settings/Applications/SettingsApplicationProviderConnections',
  component: SettingsApplicationProviderConnections,
  decorators: [ToastDecorator, ComponentWithRouterDecorator],
  args: {
    applicationId: APPLICATION_ID,
    connectionProvider: {
      name: 'github-user',
      type: 'oauth',
      displayName: 'GitHub',
      logoUrl: null,
      hasConnectionCheck: true,
      allowMultipleConnections: true,
    },
    connections: [
      NOT_INSTALLED_CONNECTION,
      REVOKED_CONNECTION,
      HEALTHY_CONNECTION,
    ],
    canStartAuthorization: true,
    isLoading: false,
    connectTitle: 'Connect with GitHub',
    redirectLocation: '/settings',
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation<
          RunConnectionChecksMutation,
          RunConnectionChecksMutationVariables
        >('RunConnectionChecks', () => {
          runConnectionChecksRequest();

          return HttpResponse.json({
            data: {
              runConnectionChecks: Object.entries(
                CHECK_RESULT_BY_CONNECTION_ID,
              ).map(([connectedAccountId, result]) => ({
                __typename: 'ConnectionCheckResult' as const,
                connectedAccountId,
                result,
              })),
            },
          });
        }),
      ],
    },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const WithConnectionChecks: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const openWindow = spyOn(window, 'open').mockReturnValue(null);

    expect(
      await canvas.findByText(
        'GitHub is not installed on any of your accounts',
      ),
    ).toBeVisible();
    expect(
      await canvas.findByText('Your organization revoked access to GitHub'),
    ).toBeVisible();
    expect(await canvas.findAllByText('Action needed')).toHaveLength(2);
    expect(await canvas.findByText('Connected')).toBeVisible();

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Install on GitHub' }),
    );

    expect(openWindow).toHaveBeenCalledWith(
      INSTALL_URL,
      '_blank',
      'noopener,noreferrer',
    );

    const checksBeforeCheckAgain = runConnectionChecksRequest.mock.calls.length;

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Check again' }),
    );

    await waitFor(() =>
      expect(runConnectionChecksRequest.mock.calls.length).toBe(
        checksBeforeCheckAgain + 1,
      ),
    );
    expect(
      await canvas.findByRole('button', { name: 'Install on GitHub' }),
    ).toBeVisible();

    openWindow.mockRestore();
  },
};

export const WithoutConnectionCheck: Story = {
  args: {
    connectionProvider: {
      name: 'github-user',
      type: 'oauth',
      displayName: 'GitHub',
      logoUrl: null,
      hasConnectionCheck: false,
      allowMultipleConnections: true,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findAllByText('Connected')).toHaveLength(3);
    expect(canvas.queryByText('Action needed')).not.toBeInTheDocument();
  },
};
