import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';

import { AuthorizeRecordsLimitNotice } from '@/applications/components/AuthorizeRecordsLimitNotice';
import { FindOAuthClientRecordsLimitsDocument } from '~/generated-metadata/graphql';

const COMPANY_LIMIT = {
  __typename: 'OAuthClientObjectRecordsLimit' as const,
  objectUniversalIdentifier: 'company-universal-identifier',
  canReadAllRecords: true,
  canCreateAllRecords: null,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: null,
  canDestroyAllRecords: null,
};

const renderNotice = ({
  canUpdateAllRecords,
  objects = [],
}: {
  canUpdateAllRecords: boolean;
  objects?: (typeof COMPANY_LIMIT)[];
}) =>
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
                        canCreateAllRecords: canUpdateAllRecords,
                        canUpdateAllRecords,
                        canSoftDeleteAllRecords: false,
                        canDestroyAllRecords: false,
                        objects,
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
      { canUpdateAllRecords: false },
      'Limited by an admin. Records: see. Some settings blocked.',
    ],
    [
      { canUpdateAllRecords: true },
      'Limited by an admin. Records: see, edit. Some settings blocked.',
    ],
    [
      { canUpdateAllRecords: true, objects: [COMPANY_LIMIT] },
      'Limited by an admin, depending on the object. Some settings blocked.',
    ],
  ])('tells the member what is left with %o', async (limit, notice) => {
    renderNotice(limit);

    expect(await screen.findByText(notice)).toBeInTheDocument();
  });
});
