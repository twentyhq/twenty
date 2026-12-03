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
  type ConnectionChecksQuery,
  type ConnectionChecksQueryVariables,
} from '~/generated-metadata/graphql';

const APPLICATION_ID = '20202020-6a7b-4c3d-8e4f-000000000101';
const CONNECTION_PROVIDER_ID = '20202020-6a7b-4c3d-8e4f-000000000102';
const UNCHECKED_CONNECTION_PROVIDER_ID = '20202020-6a7b-4c3d-8e4f-000000000103';
const INSTALL_URL = 'https://github.com/apps/twenty/installations/new';
const PROVIDER_LOGO_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%2324292f'/%3E%3C/svg%3E";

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
  connectionProviderId: CONNECTION_PROVIDER_ID,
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
  ConnectionChecksQuery['connectionChecks'][number]['result']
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

const connectionChecksRequest = fn();

const meta: Meta<typeof SettingsApplicationProviderConnections> = {
  title: 'Modules/Settings/Applications/SettingsApplicationProviderConnections',
  component: SettingsApplicationProviderConnections,
  decorators: [ToastDecorator, ComponentWithRouterDecorator],
  args: {
    applicationId: APPLICATION_ID,
    connectionProvider: {
      id: CONNECTION_PROVIDER_ID,
      name: 'github-user',
      type: 'oauth',
      displayName: 'GitHub',
      logoUrl: null,
      hasConnectionCheck: true,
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
        graphql.query<ConnectionChecksQuery, ConnectionChecksQueryVariables>(
          'ConnectionChecks',
          () => {
            connectionChecksRequest();

            return HttpResponse.json({
              data: {
                connectionChecks: Object.entries(
                  CHECK_RESULT_BY_CONNECTION_ID,
                ).map(([connectedAccountId, result]) => ({
                  __typename: 'ConnectionCheckResult' as const,
                  connectedAccountId,
                  result,
                })),
              },
            });
          },
        ),
      ],
    },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const WithSeveralFailingConnections: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('2 GitHub connections need action'),
    ).toBeVisible();
    expect(await canvas.findByText('not-installed and revoked')).toBeVisible();
    expect(
      canvas.queryByRole('button', { name: 'Install on GitHub' }),
    ).not.toBeInTheDocument();
    expect(await canvas.findAllByText('Action needed')).toHaveLength(2);
    expect(await canvas.findByText('Connected')).toBeVisible();
  },
};

export const WithOneFailingConnection: Story = {
  args: {
    connections: [NOT_INSTALLED_CONNECTION, HEALTHY_CONNECTION],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const openWindow = spyOn(window, 'open').mockReturnValue(null);

    expect(
      await canvas.findByText(
        'not-installed: GitHub is not installed on any of your accounts',
      ),
    ).toBeVisible();
    expect(await canvas.findAllByText('Action needed')).toHaveLength(1);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Install on GitHub' }),
    );

    expect(openWindow).toHaveBeenCalledWith(
      INSTALL_URL,
      '_blank',
      'noopener,noreferrer',
    );

    const checksBeforeCheckAgain = connectionChecksRequest.mock.calls.length;

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Check again' }),
    );

    await waitFor(() =>
      expect(connectionChecksRequest.mock.calls.length).toBe(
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
      id: UNCHECKED_CONNECTION_PROVIDER_ID,
      name: 'github-user',
      type: 'oauth',
      displayName: 'GitHub',
      logoUrl: null,
      hasConnectionCheck: false,
    },
    connections: [
      NOT_INSTALLED_CONNECTION,
      REVOKED_CONNECTION,
      HEALTHY_CONNECTION,
    ].map((connection) => ({
      ...connection,
      connectionProviderId: UNCHECKED_CONNECTION_PROVIDER_ID,
    })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findAllByText('Connected')).toHaveLength(3);
    expect(canvas.queryByText('Action needed')).not.toBeInTheDocument();
  },
};

export const WithProviderLogo: Story = {
  args: {
    connectionProvider: {
      id: UNCHECKED_CONNECTION_PROVIDER_ID,
      name: 'github-user',
      type: 'oauth',
      displayName: 'GitHub',
      logoUrl: PROVIDER_LOGO_URL,
      hasConnectionCheck: false,
    },
    connections: [
      {
        ...HEALTHY_CONNECTION,
        name: 'Ada Lovelace',
        handle: 'ada@example.com',
        connectionProviderId: UNCHECKED_CONNECTION_PROVIDER_ID,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByRole('img', { name: 'GitHub' })).toBeVisible();
    expect(await canvas.findByText('Ada Lovelace')).toBeVisible();
  },
};
