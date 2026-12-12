import { getProviderConnectionCheckBanner } from '@/settings/applications/utils/getProviderConnectionCheckBanner';
import { ApplicationHealthStatus } from '~/generated-metadata/graphql';

const INSTALL_URL = 'https://github.com/apps/twenty/installations/new';

const buildConnectionCheck = ({
  connectionName,
  status = ApplicationHealthStatus.WARNING,
  title = 'GitHub is not installed on any of your accounts',
  location = INSTALL_URL,
}: {
  connectionName: string;
  status?: ApplicationHealthStatus;
  title?: string;
  location?: string | null;
}) => ({
  connectionName,
  result: {
    __typename: 'ApplicationHealthCheckResult' as const,
    status,
    title,
    description: 'Install it to let Twenty reach your repositories.',
    action: {
      __typename: 'ApplicationHealthCheckAction' as const,
      label: 'Install on GitHub',
      location,
    },
  },
});

describe('getProviderConnectionCheckBanner', () => {
  it('shows nothing when no connection needs action', () => {
    expect(
      getProviderConnectionCheckBanner({
        providerDisplayName: 'GitHub',
        connectionChecks: [
          buildConnectionCheck({
            connectionName: 'octocat',
            status: ApplicationHealthStatus.OK,
          }),
        ],
      }),
    ).toBeUndefined();
  });

  it("puts the connection's name in front of a single failing check", () => {
    expect(
      getProviderConnectionCheckBanner({
        providerDisplayName: 'GitHub',
        connectionChecks: [
          buildConnectionCheck({ connectionName: 'octocat' }),
          buildConnectionCheck({
            connectionName: 'hubot',
            status: ApplicationHealthStatus.OK,
          }),
        ],
      }),
    ).toEqual({
      status: ApplicationHealthStatus.WARNING,
      title: 'octocat: GitHub is not installed on any of your accounts',
      description: 'Install it to let Twenty reach your repositories.',
      action: {
        kind: 'external',
        label: 'Install on GitHub',
        url: INSTALL_URL,
      },
    });
  });

  it('summarizes several failing checks and keeps an action they all share', () => {
    expect(
      getProviderConnectionCheckBanner({
        providerDisplayName: 'GitHub',
        connectionChecks: [
          buildConnectionCheck({ connectionName: 'octocat' }),
          buildConnectionCheck({
            connectionName: 'hubot',
            status: ApplicationHealthStatus.ERROR,
            title: 'Your organization revoked access to GitHub',
          }),
        ],
      }),
    ).toEqual({
      status: ApplicationHealthStatus.ERROR,
      title: '2 GitHub connections need action',
      description: 'octocat and hubot',
      action: {
        kind: 'external',
        label: 'Install on GitHub',
        url: INSTALL_URL,
      },
    });
  });

  it('keeps an informational status when no check warns or errors', () => {
    expect(
      getProviderConnectionCheckBanner({
        providerDisplayName: 'GitHub',
        connectionChecks: [
          buildConnectionCheck({
            connectionName: 'octocat',
            status: ApplicationHealthStatus.INFO,
          }),
          buildConnectionCheck({
            connectionName: 'hubot',
            status: ApplicationHealthStatus.INFO,
          }),
        ],
      })?.status,
    ).toBe(ApplicationHealthStatus.INFO);
  });

  it('drops the action when the failing checks ask for different ones', () => {
    const banner = getProviderConnectionCheckBanner({
      providerDisplayName: 'GitHub',
      connectionChecks: [
        buildConnectionCheck({ connectionName: 'octocat' }),
        buildConnectionCheck({
          connectionName: 'hubot',
          location: '/settings/profile',
        }),
        buildConnectionCheck({ connectionName: 'monalisa', location: null }),
      ],
    });

    expect(banner?.status).toBe(ApplicationHealthStatus.WARNING);
    expect(banner?.title).toBe('3 GitHub connections need action');
    expect(banner?.action).toBeUndefined();
  });
});
