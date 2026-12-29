import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';

import { AuthorizeRecordsLimitNotice } from '@/applications/components/AuthorizeRecordsLimitNotice';
import { FindOAuthClientRecordsLimitsDocument } from '~/generated-metadata/graphql';

const renderNotice = (canUpdateAllRecords: boolean) =>
  render(
    <I18nProvider i18n={i18n}>
      <MockedProvider
        mocks={[
          {
            request: { query: FindOAuthClientRecordsLimitsDocument },
            result: {
              data: {
                currentWorkspace: {
                  __typename: 'Workspace',
                  id: 'workspace-acme',
                  installedApplications: [
                    {
                      __typename: 'Application',
                      id: 'other-application',
                      applicationRegistrationId: 'other-registration',
                      oAuthClientRecordsLimit: null,
                    },
                    {
                      __typename: 'Application',
                      id: 'application-acme',
                      applicationRegistrationId: 'registration-acme',
                      oAuthClientRecordsLimit: {
                        __typename: 'OAuthClientRecordsLimit',
                        canReadAllRecords: true,
                        canUpdateAllRecords,
                        canSoftDeleteAllRecords: false,
                        canDestroyAllRecords: false,
                      },
                    },
                  ],
                },
              },
            },
          },
        ]}
      >
        <AuthorizeRecordsLimitNotice applicationRegistrationId="registration-acme" />
      </MockedProvider>
    </I18nProvider>,
  );

describe('AuthorizeRecordsLimitNotice', () => {
  it.each([
    [
      false,
      'Limited by an admin. Allowed on records: see. Some settings are blocked too.',
    ],
    [
      true,
      'Limited by an admin. Allowed on records: see, edit. Some settings are blocked too.',
    ],
  ])('tells the member what is left', async (canUpdateAllRecords, notice) => {
    renderNotice(canUpdateAllRecords);

    expect(await screen.findByText(notice)).toBeInTheDocument();
  });
});
