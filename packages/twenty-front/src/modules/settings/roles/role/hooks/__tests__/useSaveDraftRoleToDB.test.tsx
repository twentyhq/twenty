import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import {
  SaveRoleDocument,
  UpdateWorkspaceMemberRoleDocument,
} from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const mockMutationsByDocument = new Map<unknown, jest.Mock>();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useMutation: (document: unknown) => {
    if (!mockMutationsByDocument.has(document)) {
      mockMutationsByDocument.set(
        document,
        jest.fn().mockResolvedValue({ data: { saveRole: { id: 'role-id' } } }),
      );
    }

    return [mockMutationsByDocument.get(document)];
  },
  useApolloClient: () => ({
    query: jest.fn().mockResolvedValue({ data: { getRoles: [ROLE] } }),
  }),
}));

const ROLE: RoleWithPartialMembers = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  id: 'role-id',
  universalIdentifier: 'role-universal-identifier',
  label: 'Sales',
  canBeAssignedToUsers: true,
  workspaceMembers: [
    {
      id: 'workspace-member-id',
      name: { firstName: 'Ada', lastName: 'Lovelace' },
      userEmail: 'ada@example.com',
      userId: 'user-id',
    },
  ],
};

const saveDraftRole = async ({
  draftRole,
  isCreateMode,
}: {
  draftRole: RoleWithPartialMembers;
  isCreateMode: boolean;
}) => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, mockCurrentWorkspace);

  const { result } = renderHook(
    () =>
      useSaveDraftRoleToDB({
        roleId: 'role-id',
        isCreateMode,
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
};

describe('useSaveDraftRoleToDB', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  beforeEach(() => {
    mockMutationsByDocument.clear();
  });

  it('saves the whole role in one mutation', async () => {
    await saveDraftRole({ draftRole: ROLE, isCreateMode: false });

    const saveRole = mockMutationsByDocument.get(SaveRoleDocument);

    expect(saveRole).toHaveBeenCalledTimes(1);
    expect(saveRole).toHaveBeenCalledWith({
      variables: {
        role: expect.objectContaining({
          universalIdentifier: 'role-universal-identifier',
          label: 'Sales',
        }),
      },
    });
    expect(
      mockMutationsByDocument.get(UpdateWorkspaceMemberRoleDocument),
    ).not.toHaveBeenCalled();
  });

  it('creates a role under the id the page chose, then assigns its members', async () => {
    await saveDraftRole({
      draftRole: { ...ROLE, id: '', universalIdentifier: undefined },
      isCreateMode: true,
    });

    expect(mockMutationsByDocument.get(SaveRoleDocument)).toHaveBeenCalledWith({
      variables: {
        role: expect.objectContaining({ universalIdentifier: 'role-id' }),
      },
    });
    expect(
      mockMutationsByDocument.get(UpdateWorkspaceMemberRoleDocument),
    ).toHaveBeenCalledWith({
      variables: {
        roleId: 'role-id',
        workspaceMemberId: 'workspace-member-id',
      },
    });
  });
});
