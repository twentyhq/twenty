import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithCanAccessAllApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleWithCanAccessAllApplications';
import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { UpsertRoleApplicationsDocument } from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const mockMutationsByDocument = new Map<unknown, jest.Mock>();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useMutation: (document: unknown) => {
    if (!mockMutationsByDocument.has(document)) {
      mockMutationsByDocument.set(document, jest.fn().mockResolvedValue({}));
    }

    return [mockMutationsByDocument.get(document)];
  },
  useApolloClient: () => ({
    query: jest
      .fn()
      .mockResolvedValue({ data: { getRoles: [mockPersistedRole] } }),
  }),
}));

const INSTALLED_APPLICATION = {
  description: null,
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  runHealthCheckOnUserPreferences: false,
};

const mockPersistedRole: RoleWithPartialMembers = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  id: 'role-id',
  label: 'Sales',
  isEditable: true,
  canAccessAllApplications: true,
  roleApplications: [
    {
      id: 'linkedin-entry-id',
      roleId: 'role-id',
      authorizedApplicationId: 'linkedin-id',
      canAccessApplication: false,
      canAccessAllPermissionFlags: false,
    },
  ],
};

const saveDraftRole = async (draftRole: RoleWithPartialMembers) => {
  const store = createStore();

  store.set(
    settingsPersistedRoleFamilyState.atomFamily('role-id'),
    mockPersistedRole,
  );
  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    installedApplications: [
      {
        ...INSTALLED_APPLICATION,
        id: 'standard-id',
        name: 'Standard',
        universalIdentifier: TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      },
      {
        ...INSTALLED_APPLICATION,
        id: 'exa-id',
        name: 'Exa',
        universalIdentifier: 'exa',
      },
      {
        ...INSTALLED_APPLICATION,
        id: 'linkedin-id',
        name: 'LinkedIn',
        universalIdentifier: 'linkedin',
      },
    ],
  });

  const { result } = renderHook(
    () =>
      useSaveDraftRoleToDB({
        roleId: 'role-id',
        isCreateMode: false,
        draftRole,
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <JotaiProvider store={store}>{children}</JotaiProvider>
      ),
    },
  );

  await act(async () => {
    await result.current.saveDraftRoleToDB();
  });

  return mockMutationsByDocument.get(UpsertRoleApplicationsDocument);
};

describe('useSaveDraftRoleToDB', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  beforeEach(() => {
    mockMutationsByDocument.clear();
  });

  it('keeps installed apps as they are when apps installed later are turned off', async () => {
    const upsertRoleApplications = await saveDraftRole(
      getRoleWithCanAccessAllApplications({
        role: mockPersistedRole,
        applications: [
          { id: 'exa-id', name: 'Exa', isWorkspaceCustomApplication: false },
        ],
        canAccessAllApplications: false,
      }),
    );

    expect(upsertRoleApplications).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          upsertRoleApplicationsInput: {
            roleId: 'role-id',
            roleApplications: [
              {
                authorizedApplicationId: 'exa-id',
                canAccessApplication: true,
                canAccessAllPermissionFlags: true,
              },
              {
                authorizedApplicationId: 'linkedin-id',
                canAccessApplication: false,
                canAccessAllPermissionFlags: false,
              },
            ],
          },
        },
      }),
    );
  });

  it('leaves the apps alone when nothing about them changed', async () => {
    const upsertRoleApplications = await saveDraftRole({
      ...mockPersistedRole,
      label: 'Sales team',
    });

    expect(upsertRoleApplications).not.toHaveBeenCalled();
  });
});
