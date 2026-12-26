import { isDefined } from 'twenty-shared/utils';
import { settingsNewRoleTargetsFamilyState } from '@/settings/roles/states/settingsNewRoleTargetsFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useMutation } from '@apollo/client/react';
import { UpdateWorkspaceMemberRoleDocument } from '~/generated-metadata/graphql';

type AddWorkspaceMemberToRoleAndUpdateStateParams = {
  workspaceMemberId: string;
};

type UpdateWorkspaceMemberRoleDraftStateParams = {
  workspaceMember: PartialWorkspaceMember;
};

type AddWorkspaceMembersToRoleParams = {
  roleId: string;
  workspaceMemberIds: string[];
};

export const useUpdateWorkspaceMemberRole = (roleId: string) => {
  const setSettingsPersistedRole = useSetAtomFamilyState(
    settingsPersistedRoleFamilyState,
    roleId,
  );
  const setSettingsNewRoleTargets = useSetAtomFamilyState(
    settingsNewRoleTargetsFamilyState,
    roleId,
  );

  const [updateWorkspaceMemberRoleMutation] = useMutation(
    UpdateWorkspaceMemberRoleDocument,
  );

  const updateWorkspaceMemberRoleDraftState = ({
    workspaceMember,
  }: UpdateWorkspaceMemberRoleDraftStateParams) => {
    setSettingsNewRoleTargets((newRoleTargets) => ({
      ...newRoleTargets,
      workspaceMembers: [
        ...newRoleTargets.workspaceMembers,
        {
          id: workspaceMember.id,
          name: workspaceMember.name,
          userEmail: workspaceMember.userEmail,
          userId: workspaceMember.userId,
          avatarUrl: workspaceMember.avatarUrl,
        },
      ],
    }));
  };

  const addWorkspaceMemberToRoleAndUpdateState = async ({
    workspaceMemberId,
  }: AddWorkspaceMemberToRoleAndUpdateStateParams) => {
    const { data } = await updateWorkspaceMemberRoleMutation({
      variables: {
        workspaceMemberId,
        roleId,
      },
    });

    if (data?.updateWorkspaceMemberRole !== undefined) {
      const updatedWorkspaceMember = data.updateWorkspaceMemberRole;

      setSettingsPersistedRole((persistedRole) =>
        isDefined(persistedRole)
          ? {
              ...persistedRole,
              workspaceMembers: [
                ...persistedRole.workspaceMembers,
                {
                  id: updatedWorkspaceMember.id,
                  name: updatedWorkspaceMember.name,
                  userEmail: updatedWorkspaceMember.userEmail,
                  userId: updatedWorkspaceMember.userId,
                },
              ],
            }
          : persistedRole,
      );
    }

    return data?.updateWorkspaceMemberRole;
  };

  const addWorkspaceMembersToRole = async ({
    roleId,
    workspaceMemberIds,
  }: AddWorkspaceMembersToRoleParams) => {
    await Promise.all(
      workspaceMemberIds.map((workspaceMemberId) =>
        updateWorkspaceMemberRoleMutation({
          variables: {
            roleId,
            workspaceMemberId,
          },
        }),
      ),
    );
  };

  return {
    addWorkspaceMemberToRoleAndUpdateState,
    updateWorkspaceMemberRoleDraftState,
    addWorkspaceMembersToRole,
  };
};
