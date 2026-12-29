import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeatureFlagKey } from 'twenty-shared/types';
import { ThemeProvider } from 'twenty-ui/theme';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOAuthClientAccessTab } from '@/settings/applications/components/SettingsOAuthClientAccessTab';
import { useOAuthClientAccess } from '@/settings/applications/hooks/useOAuthClientAccess';
import {
  ApplicationRegistrationSourceType,
  type OAuthClientRecordsLimitFieldsFragment,
  PermissionFlagType,
  SaveOAuthClientRecordsLimitDocument,
} from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const APPLICATION_ID = 'application-acme';

const READ_ONLY: OAuthClientRecordsLimitFieldsFragment = {
  __typename: 'OAuthClientRecordsLimit',
  canReadAllRecords: true,
  canCreateAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  objects: [],
};

const AccessPage = ({
  sourceType,
  recordsLimit,
}: {
  sourceType: ApplicationRegistrationSourceType;
  recordsLimit: OAuthClientRecordsLimitFieldsFragment | null;
}) => {
  const access = useOAuthClientAccess({
    application: {
      id: APPLICATION_ID,
      applicationRegistration: {
        __typename: 'ApplicationRegistrationSummary',
        id: 'registration-acme',
        sourceType,
        latestAvailableVersion: null,
        logoUrl: null,
      },
      oAuthClientRecordsLimit: recordsLimit,
    },
  });

  if (!access.hasAccessTab) {
    return <>No access tab</>;
  }

  return (
    <>
      <SettingsOAuthClientAccessTab
        applicationId={APPLICATION_ID}
        applicationName="Acme"
        savedRole={access.savedRole}
      />
      {access.isDirty && (
        <>
          <button onClick={access.saveAccess}>Save</button>
          <button onClick={access.cancelAccess}>Cancel</button>
        </>
      )}
    </>
  );
};

const renderAccessPage = ({
  apolloMocks = [],
  sourceType = ApplicationRegistrationSourceType.OAUTH_ONLY,
  recordsLimit = null,
  isFeatureEnabled = true,
}: {
  apolloMocks?: MockedResponse[];
  sourceType?: ApplicationRegistrationSourceType;
  recordsLimit?: OAuthClientRecordsLimitFieldsFragment | null;
  isFeatureEnabled?: boolean;
} = {}) =>
  render(
    <I18nProvider i18n={i18n}>
      <ThemeProvider colorScheme="light">
        <AccessPage sourceType={sourceType} recordsLimit={recordsLimit} />
      </ThemeProvider>
    </I18nProvider>,
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks,
        onInitializeJotaiStore: (store) => {
          store.set(currentWorkspaceState.atom, {
            ...mockCurrentWorkspace,
            featureFlags: [
              {
                __typename: 'FeatureFlag',
                key: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
                value: isFeatureEnabled,
              },
            ],
          });
          store.set(currentUserWorkspaceState.atom, {
            ...mockedUserData.currentUserWorkspace,
            permissionFlags: [
              PermissionFlagType.APPLICATIONS,
              PermissionFlagType.ROLES,
            ],
          });
        },
      }),
    },
  );

describe('useOAuthClientAccess', () => {
  it('starts from full access and saves what the admin takes away, creation included', async () => {
    const user = userEvent.setup();
    const result = jest.fn(() => ({
      data: {
        saveOAuthClientRecordsLimit: {
          __typename: 'Application' as const,
          id: APPLICATION_ID,
          oAuthClientRecordsLimit: READ_ONLY,
        },
      },
    }));

    renderAccessPage({
      apolloMocks: [
        {
          request: {
            query: SaveOAuthClientRecordsLimitDocument,
            variables: {
              input: {
                applicationId: APPLICATION_ID,
                canReadAllRecords: true,
                canCreateAllRecords: false,
                canUpdateAllRecords: false,
                canSoftDeleteAllRecords: false,
                canDestroyAllRecords: false,
                objects: [],
              },
            },
          },
          result,
        },
      ],
    });

    await user.click(screen.getByText('See, edit, delete, destroy'));
    await user.click(screen.getByRole('option', { name: /Edit/ }));
    await user.click(screen.getByRole('option', { name: /Delete/ }));
    await user.click(screen.getByRole('option', { name: /Destroy/ }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByText('Save'));

    await waitFor(() => expect(result).toHaveBeenCalled());
  });

  it('limits a single object, and lifts it with the override', async () => {
    const user = userEvent.setup();

    renderAccessPage({
      recordsLimit: {
        ...READ_ONLY,
        canCreateAllRecords: true,
        canUpdateAllRecords: true,
        canSoftDeleteAllRecords: true,
        canDestroyAllRecords: true,
        objects: [
          {
            __typename: 'OAuthClientObjectRecordsLimit',
            objectUniversalIdentifier:
              getMockObjectMetadataItemOrThrow('company').universalIdentifier,
            canReadAllRecords: true,
            canCreateAllRecords: false,
            canUpdateAllRecords: false,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
          },
        ],
      },
    });

    await user.click(screen.getByText('Companies'));
    await user.click(screen.getByRole('button', { name: 'Remove override' }));

    expect(screen.queryByText('Companies')).not.toBeInTheDocument();
    expect(screen.getByText('Save')).toBeInTheDocument();
  });

  it('goes back to the saved limit on cancel', async () => {
    const user = userEvent.setup();

    renderAccessPage({ recordsLimit: READ_ONLY });

    expect(screen.queryByText('Cancel')).not.toBeInTheDocument();

    await user.click(screen.getByText('See'));
    await user.click(screen.getByRole('option', { name: /Edit/ }));

    expect(screen.getByText('See, edit')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await user.click(screen.getByText('Cancel'));

    expect(screen.queryByText('See, edit')).not.toBeInTheDocument();
    expect(screen.queryByText('Cancel')).not.toBeInTheDocument();
  });

  it.each([
    { sourceType: ApplicationRegistrationSourceType.NPM },
    { isFeatureEnabled: false },
  ])('has no tab with %o', (options) => {
    renderAccessPage(options);

    expect(screen.getByText('No access tab')).toBeInTheDocument();
  });
});
