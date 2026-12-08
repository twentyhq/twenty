import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { SettingsApplicationPendingPermissionsSection } from '@/settings/applications/components/SettingsApplicationPendingPermissionsSection';
import { APPLICATION_PENDING_PERMISSIONS_FRAGMENT } from '@/settings/applications/graphql/fragments/applicationPendingPermissionsFragment';
import { AppToaster } from '@/ui/feedback/toast/components/AppToaster';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ThemeProvider } from 'twenty-ui/theme';
import {
  type ApplicationPendingPermissions,
  ApproveApplicationPendingPermissionsDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { mockedUserData } from '~/testing/mock-data/users';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const APPLICATION_ID = '20202020-6f6a-4b8e-9c3a-7a4b1c2d3e4f';

const FIND_APPLICATION_PENDING_PERMISSIONS = gql`
  ${APPLICATION_PENDING_PERMISSIONS_FRAGMENT}
  query FindApplicationPendingPermissions($id: UUID!) {
    findOneApplication(id: $id) {
      id
      version
      pendingPermissions {
        ...ApplicationPendingPermissionsFields
      }
    }
  }
`;

const PENDING_PERMISSIONS = {
  __typename: 'ApplicationPendingPermissions',
  recordsPermissions: {
    __typename: 'ApplicationPendingRecordsPermissions',
    canReadAllRecords: false,
    canCreateAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    objects: [
      {
        __typename: 'ApplicationPendingObjectRecordsPermissions',
        objectMetadataId: '20202020-0000-4000-8000-000000000001',
        objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
        canReadAllRecords: true,
        canCreateAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
      },
    ],
  },
  canUpdateAllSettings: false,
  canAccessAllTools: true,
  canAccessAllAgentChatChannels: false,
  permissionFlagUniversalIdentifiers: [SystemPermissionFlag.WORKFLOWS],
};

const findPendingPermissionsMock: MockedResponse = {
  request: {
    query: FIND_APPLICATION_PENDING_PERMISSIONS,
    variables: { id: APPLICATION_ID },
  },
  result: {
    data: {
      findOneApplication: {
        __typename: 'Application',
        id: APPLICATION_ID,
        version: '2.0.0',
        pendingPermissions: PENDING_PERMISSIONS,
      },
    },
  },
};

const approveMock: MockedResponse = {
  request: {
    query: ApproveApplicationPendingPermissionsDocument,
    variables: { applicationId: APPLICATION_ID, applicationVersion: '2.0.0' },
  },
  result: {
    data: {
      approveApplicationPendingPermissions: {
        __typename: 'Application',
        id: APPLICATION_ID,
        pendingPermissions: null,
      },
    },
  },
};

const InstalledApplicationPendingPermissions = () => {
  const { data } = useQuery<{
    findOneApplication: {
      version: string;
      pendingPermissions: ApplicationPendingPermissions | null;
    };
  }>(FIND_APPLICATION_PENDING_PERMISSIONS, {
    variables: { id: APPLICATION_ID },
  });

  const application = data?.findOneApplication;

  return (
    <SettingsApplicationPendingPermissionsSection
      applicationId={APPLICATION_ID}
      version={application?.version}
      pendingPermissions={application?.pendingPermissions}
    />
  );
};

const renderSection = (permissionFlags: PermissionFlagType[]) =>
  render(
    <I18nProvider i18n={i18n}>
      <ThemeProvider colorScheme="light">
        <MemoryRouter>
          <InstalledApplicationPendingPermissions />
          <AppToaster />
        </MemoryRouter>
      </ThemeProvider>
    </I18nProvider>,
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [findPendingPermissionsMock, approveMock],
        onInitializeJotaiStore: (store) =>
          store.set(currentUserWorkspaceState.atom, {
            ...mockedUserData.currentUserWorkspace,
            permissionFlags,
          }),
      }),
    },
  );

describe('SettingsApplicationPendingPermissionsSection', () => {
  it('shows what the new version asks for', async () => {
    renderSection([PermissionFlagType.APPLICATIONS, PermissionFlagType.ROLES]);

    expect(
      await screen.findByText('Version 2.0.0 asks for more access'),
    ).toBeInTheDocument();
    expect(screen.getByText('Read 1 object')).toBeInTheDocument();
    expect(screen.getByText('Use all tools')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
  });

  it('clears the pending permissions once approved', async () => {
    renderSection([PermissionFlagType.APPLICATIONS, PermissionFlagType.ROLES]);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Approve' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByText('Version 2.0.0 asks for more access'),
      ).not.toBeInTheDocument(),
    );
  });

  it('asks for an admin when the member cannot manage both apps and roles', async () => {
    renderSection([PermissionFlagType.APPLICATIONS]);

    expect(
      await screen.findByText(
        'Ask an admin who can manage apps and roles to approve.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Approve' }),
    ).not.toBeInTheDocument();
  });
});
