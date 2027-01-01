import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ToastProvider } from 'twenty-ui/components/feedback';
import { ThemeProvider } from 'twenty-ui/theme';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsSharedItemsSection } from '@/settings/roles/role-permissions/shared-items/components/SettingsSharedItemsSection';
import {
  FeatureFlagKey,
  GetSharedItemsDocument,
  type GetSharedItemsQuery,
  MetadataShareAccessLevel,
  PermissionFlagType,
  RecordSharePrincipalType,
  ShareableMetadataName,
} from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

dynamicActivate(SOURCE_LOCALE);

const ROLE_ID = '20202020-0000-4000-8000-000000000001';
const MEMBER_ID = '20202020-0000-4000-8000-000000000002';

const SHARED_WITH_ROLE = {
  __typename: 'SharedItemDTO' as const,
  id: '20202020-0000-4000-8000-000000000003',
  metadataName: ShareableMetadataName.WORKFLOW,
  metadataId: '20202020-0000-4000-8000-000000000004',
  label: 'Assign new leads',
  ownerWorkspaceMemberId: mockedWorkspaceMemberData.id,
  principalId: ROLE_ID,
  principalType: RecordSharePrincipalType.ROLE,
  accessLevel: MetadataShareAccessLevel.RUNNER,
};

const SHARED_WITH_MEMBER = {
  ...SHARED_WITH_ROLE,
  id: '20202020-0000-4000-8000-000000000005',
  metadataName: ShareableMetadataName.AGENT,
  label: 'Contract reviewer',
  principalId: MEMBER_ID,
  principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
};

const renderSection = ({
  sharedItems,
  permissionFlags = [PermissionFlagType.ROLES],
  principalLabelById,
}: {
  sharedItems: GetSharedItemsQuery['sharedItems'];
  permissionFlags?: PermissionFlagType[];
  principalLabelById?: Record<string, string>;
}) => {
  const store = createStore();
  const findSharedItems = jest.fn(() => ({ data: { sharedItems } }));
  const principal = { roleId: ROLE_ID };

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      { key: FeatureFlagKey.IS_METADATA_SHARING_ENABLED, value: true },
    ],
  });
  store.set(currentUserWorkspaceState.atom, {
    permissionFlags,
    twoFactorAuthenticationMethodSummary: [],
    objectRecordsPermissions: [],
  });
  store.set(currentWorkspaceMembersState.atom, [mockedWorkspaceMemberData]);

  render(
    <JotaiProvider store={store}>
      <MockedProvider
        mocks={[
          {
            request: {
              query: GetSharedItemsDocument,
              variables: { principal },
            },
            result: findSharedItems,
          },
        ]}
      >
        <ThemeProvider colorScheme="light">
          <I18nProvider i18n={i18n}>
            <ToastProvider>
              <SettingsSharedItemsSection
                principal={principal}
                description="What is shared"
                principalLabelById={principalLabelById}
              />
            </ToastProvider>
          </I18nProvider>
        </ThemeProvider>
      </MockedProvider>
    </JotaiProvider>,
  );

  return { findSharedItems };
};

describe('SettingsSharedItemsSection', () => {
  it('should list the name, owner and access of each shared item', async () => {
    renderSection({ sharedItems: [SHARED_WITH_ROLE] });

    expect(await screen.findByText('Assign new leads')).toBeVisible();
    expect(
      screen.getByText(
        `${mockedWorkspaceMemberData.name.firstName} ${mockedWorkspaceMemberData.name.lastName}`,
      ),
    ).toBeVisible();
    expect(screen.getByText('Runner')).toBeVisible();
    expect(screen.queryByText('Shared with')).not.toBeInTheDocument();
  });

  it('should tell items shared with a member from items shared with their role', async () => {
    renderSection({
      sharedItems: [SHARED_WITH_ROLE, SHARED_WITH_MEMBER],
      principalLabelById: { [ROLE_ID]: 'Sales role', [MEMBER_ID]: 'Jony' },
    });

    expect(await screen.findByText('Shared with')).toBeVisible();
    expect(screen.getByText('Sales role')).toBeVisible();
    expect(screen.getByText('Jony')).toBeVisible();
  });

  it('should name an owner who left the workspace', async () => {
    renderSection({
      sharedItems: [{ ...SHARED_WITH_ROLE, ownerWorkspaceMemberId: null }],
    });

    expect(await screen.findByText('Deleted member')).toBeVisible();
  });

  it('should not show the section when nothing is shared', async () => {
    const { findSharedItems } = renderSection({ sharedItems: [] });

    await waitFor(() => expect(findSharedItems).toHaveBeenCalled());

    expect(screen.queryByText('Shared items')).not.toBeInTheDocument();
  });

  it('should not ask for shared items without the permission to manage roles', () => {
    const { findSharedItems } = renderSection({
      sharedItems: [SHARED_WITH_ROLE],
      permissionFlags: [],
    });

    expect(findSharedItems).not.toHaveBeenCalled();
    expect(screen.queryByText('Shared items')).not.toBeInTheDocument();
  });
});
