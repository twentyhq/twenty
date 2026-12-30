import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from 'twenty-ui/theme';

import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import {
  FindApplicationRegistrationByClientIdDocument,
  OAuthClientInstallRequestStatus,
  OAuthClientInstallRequestStatusDocument,
  RequestOAuthClientInstallDocument,
} from '~/generated-metadata/graphql';
import { Authorize } from '~/pages/auth/Authorize';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const CLIENT_ID = 'acme-reports';

const buildStatusMock = (status: OAuthClientInstallRequestStatus) => ({
  request: {
    query: OAuthClientInstallRequestStatusDocument,
    variables: { clientId: CLIENT_ID },
  },
  result: { data: { oAuthClientInstallRequestStatus: status } },
});

const renderAuthorize = (apolloMocks: MockedResponse[]) =>
  render(
    <I18nProvider i18n={i18n}>
      <ThemeProvider colorScheme="light">
        <MemoryRouter
          initialEntries={[
            `/authorize?client_id=${CLIENT_ID}&redirect_uri=https://reports.acme.dev/callback`,
          ]}
        >
          <Authorize />
        </MemoryRouter>
      </ThemeProvider>
    </I18nProvider>,
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [
          {
            request: {
              query: FindApplicationRegistrationByClientIdDocument,
              variables: { clientId: CLIENT_ID },
            },
            result: {
              data: {
                findApplicationRegistrationByClientId: {
                  __typename: 'PublicApplicationRegistration',
                  id: 'registration',
                  name: 'Acme Reports',
                  logoUrl: null,
                  websiteUrl: null,
                  oAuthScopes: ['api'],
                  isVerified: false,
                  isClaimingVerifiedClientName: false,
                },
              },
            },
          },
          ...apolloMocks,
        ],
        onInitializeJotaiStore: (store) =>
          store.set(isCookieAuthActiveState.atom, true),
      }),
    },
  );

describe('Authorize', () => {
  it('lets a member ask an admin, then shows that the request is waiting', async () => {
    renderAuthorize([
      buildStatusMock(OAuthClientInstallRequestStatus.CAN_REQUEST),
      {
        request: {
          query: RequestOAuthClientInstallDocument,
          variables: { clientId: CLIENT_ID },
        },
        result: {
          data: {
            requestOAuthClientInstall: OAuthClientInstallRequestStatus.PENDING,
          },
        },
      },
      buildStatusMock(OAuthClientInstallRequestStatus.PENDING),
    ]);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ask an admin' }),
    );

    expect(
      await screen.findByText(/Waiting for an admin to accept your request/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Authorize' }),
    ).not.toBeInTheDocument();
  });

  it('tells a member that an admin declined', async () => {
    renderAuthorize([
      buildStatusMock(OAuthClientInstallRequestStatus.DECLINED),
    ]);

    expect(
      await screen.findByText(
        'An admin declined your request to connect Acme Reports.',
      ),
    ).toBeInTheDocument();
  });

  it('lets a member authorize when no request is needed', async () => {
    renderAuthorize([
      buildStatusMock(OAuthClientInstallRequestStatus.NOT_NEEDED),
    ]);

    expect(
      await screen.findByRole('button', { name: 'Authorize' }),
    ).toBeInTheDocument();
  });

  it('shows an error instead of the consent when the request status cannot be loaded', async () => {
    renderAuthorize([
      {
        request: {
          query: OAuthClientInstallRequestStatusDocument,
          variables: { clientId: CLIENT_ID },
        },
        error: new Error('Network error'),
      },
    ]);

    expect(
      await screen.findByText(/Unable to load application details/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Authorize' }),
    ).not.toBeInTheDocument();
  });
});
