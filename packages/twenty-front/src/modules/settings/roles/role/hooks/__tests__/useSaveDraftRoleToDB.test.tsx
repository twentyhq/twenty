import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { type RoleManifest } from 'twenty-shared/application';
import {
  SaveRoleDocument,
  UpdateWorkspaceMemberRoleDocument,
} from '~/generated-metadata/graphql';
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
    query: jest
      .fn()
      .mockResolvedValue({ data: { getRoles: [{ id: 'role-id' }] } }),
  }),
}));

const ROLE: RoleManifest = {
  universalIdentifier: 'role-universal-identifier',
  label: 'Sales',
  canBeAssignedToUsers: true,
  recordsPermissions: { objects: [] },
};

const saveDraftRole = async ({ isCreateMode }: { isCreateMode: boolean }) => {
  const { result } = renderHook(
    () =>
      useSaveDraftRoleToDB({
        roleId: 'role-id',
        isCreateMode,
        draftRole: ROLE,
        newRoleTargets: {
          workspaceMembers: [
            {
              id: 'workspace-member-id',
              name: { firstName: 'Ada', lastName: 'Lovelace' },
              userEmail: 'ada@example.com',
              userId: 'user-id',
            },
          ],
        },
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <JotaiProvider store={createStore()}>{children}</JotaiProvider>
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
    await saveDraftRole({ isCreateMode: false });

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

  it('assigns the members picked while creating once the role is saved', async () => {
    await saveDraftRole({ isCreateMode: true });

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
