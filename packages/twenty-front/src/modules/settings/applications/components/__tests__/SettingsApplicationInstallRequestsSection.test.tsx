import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsApplicationInstallRequestsSection } from '@/settings/applications/components/SettingsApplicationInstallRequestsSection';
import { AppToaster } from '@/ui/feedback/toast/components/AppToaster';
import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from 'twenty-ui/theme';
import {
  AcceptOAuthClientInstallRequestDocument,
  DeclineOAuthClientInstallRequestDocument,
  PendingOAuthClientInstallRequestsDocument,
} from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const buildRequestsMock = (requestIds: string[]) => ({
  request: { query: PendingOAuthClientInstallRequestsDocument },
  result: {
    data: {
      pendingOAuthClientInstallRequests: requestIds.map((id) => ({
        __typename: 'OAuthClientInstallRequest',
        id,
        userId: 'user-jane',
        redirectUris: ['https://claude.example.com/callback'],
        applicationRegistration: {
          __typename: 'PublicApplicationRegistration',
          id: `registration-${id}`,
          name: 'Claude',
          logoUrl: null,
          isVerified: false,
          isClaimingVerifiedClientName: true,
        },
      })),
    },
  },
});

const renderSection = ({
  apolloMocks,
  isOAuthClientInstallRestricted = true,
}: {
  apolloMocks: MockedResponse[];
  isOAuthClientInstallRestricted?: boolean;
}) =>
  render(
    <I18nProvider i18n={i18n}>
      <ThemeProvider colorScheme="light">
        <MemoryRouter>
          <SettingsApplicationInstallRequestsSection />
          <AppToaster />
        </MemoryRouter>
      </ThemeProvider>
    </I18nProvider>,
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks,
        onInitializeJotaiStore: (store) => {
          store.set(currentWorkspaceState.atom, {
            ...mockCurrentWorkspace,
            isOAuthClientInstallRestricted,
          });
          store.set(currentWorkspaceMembersState.atom, [
            {
              __typename: 'WorkspaceMember',
              id: 'member-jane',
              userId: 'user-jane',
              userEmail: 'jane@acme.dev',
              name: {
                __typename: 'FullName',
                firstName: 'Jane',
                lastName: 'Doe',
              },
            },
          ]);
        },
      }),
    },
  );

describe('SettingsApplicationInstallRequestsSection', () => {
  it('shows who asked, where the app redirects and that it is unverified', async () => {
    renderSection({ apolloMocks: [buildRequestsMock(['request'])] });

    expect(await screen.findByText('Claude')).toBeInTheDocument();
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(screen.getByText('claude.example.com')).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it.each([
    {
      button: 'Accept',
      query: AcceptOAuthClientInstallRequestDocument,
      data: { acceptOAuthClientInstallRequest: true },
      toast: 'Claude installed',
    },
    {
      button: 'Decline',
      query: DeclineOAuthClientInstallRequestDocument,
      data: { declineOAuthClientInstallRequest: true },
      toast: 'Request to connect Claude declined',
    },
  ])(
    'removes the request on $button',
    async ({ button, query, data, toast }) => {
      renderSection({
        apolloMocks: [
          buildRequestsMock(['request']),
          {
            request: { query, variables: { id: 'request' } },
            result: { data },
          },
          buildRequestsMock([]),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: button }),
      );

      expect(await screen.findByText(toast)).toBeInTheDocument();
      await waitFor(() =>
        expect(screen.queryByText('Requests')).not.toBeInTheDocument(),
      );
    },
  );

  it('shows nothing when members can connect any app', async () => {
    renderSection({
      apolloMocks: [buildRequestsMock(['request'])],
      isOAuthClientInstallRestricted: false,
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.queryByText('Requests')).not.toBeInTheDocument();
  });
});
