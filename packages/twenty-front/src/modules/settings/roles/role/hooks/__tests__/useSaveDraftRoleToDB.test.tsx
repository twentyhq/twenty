import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import {
  UpdateOneRoleDocument,
  UpsertRoleApplicationsDocument,
} from '~/generated-metadata/graphql';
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

  return {
    updateRole: mockMutationsByDocument.get(UpdateOneRoleDocument),
    upsertRoleApplications: mockMutationsByDocument.get(
      UpsertRoleApplicationsDocument,
    ),
  };
};

describe('useSaveDraftRoleToDB', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  beforeEach(() => {
    mockMutationsByDocument.clear();
  });

  it('saves only the default when all apps is turned off', async () => {
    const { updateRole, upsertRoleApplications } = await saveDraftRole({
      ...mockPersistedRole,
      canAccessAllApplications: false,
    });

    expect(updateRole).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          updateRoleInput: {
            id: 'role-id',
            update: expect.objectContaining({
              canAccessAllApplications: false,
            }),
          },
        },
      }),
    );
    expect(upsertRoleApplications).not.toHaveBeenCalled();
  });

  it('saves the apps the role sets on its own', async () => {
    const { upsertRoleApplications } = await saveDraftRole(
      getRoleWithApplicationAccess({
        role: mockPersistedRole,
        application: {
          id: 'exa-id',
          universalIdentifier: 'exa',
          kind: 'installed',
        },
        access: { canAccessAllPermissionFlags: false },
      }),
    );

    expect(upsertRoleApplications).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          upsertRoleApplicationsInput: {
            roleId: 'role-id',
            roleApplications: [
              {
                authorizedApplicationId: 'linkedin-id',
                canAccessApplication: false,
                canAccessAllPermissionFlags: false,
              },
              {
                authorizedApplicationId: 'exa-id',
                canAccessApplication: true,
                canAccessAllPermissionFlags: false,
              },
            ],
          },
        },
      }),
    );
  });

  it('leaves the apps alone when nothing about them changed', async () => {
    const { upsertRoleApplications } = await saveDraftRole({
      ...mockPersistedRole,
      label: 'Sales team',
    });

    expect(upsertRoleApplications).not.toHaveBeenCalled();
  });
});
