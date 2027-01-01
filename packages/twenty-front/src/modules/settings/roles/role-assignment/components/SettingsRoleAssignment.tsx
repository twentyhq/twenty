import { useAssignRole } from '@/settings/roles/hooks/useAssignRole';
import { settingsNewRoleTargetsFamilyState } from '@/settings/roles/states/settingsNewRoleTargetsFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { isDefined } from 'twenty-shared/utils';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { RoleAssignmentSection } from '@/settings/roles/role-assignment/components/RoleAssignmentSection';
import { SettingsRoleAssignmentConfirmationModal } from '@/settings/roles/role-assignment/components/SettingsRoleAssignmentConfirmationModal';
import { type SettingsRoleAssignmentConfirmationModalSelectedRoleTarget } from '@/settings/roles/role-assignment/types/SettingsRoleAssignmentConfirmationModalSelectedRoleTarget';
import { useSettingsAllRoles } from '@/settings/roles/hooks/useSettingsAllRoles';
import { useSettingsRoleTargets } from '@/settings/roles/hooks/useSettingsRoleTargets';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { isDialogOpenedComponentState } from '@/ui/layout/dialog/states/isDialogOpenedComponentState';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useState } from 'react';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SettingsPath } from 'twenty-shared/types';
import { useQuery } from '@apollo/client/react';
import { type FlatAgent } from '@/metadata-store/types/FlatAgent';
import {
  type ApiKeyForRole,
  FindManyAgentsDocument,
  GetApiKeysDocument,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { ROLE_ASSIGNMENT_CONFIRMATION_MODAL_ID } from '@/settings/roles/role-assignment/constants/RoleAssignmentConfirmationModalId';
import { ROLE_TARGET_CONFIG } from '@/settings/roles/role-assignment/constants/RoleTargetConfig';
import { buildRoleMaps } from '@/settings/roles/role-assignment/utils/buildRoleMaps';
import { doNotTranslate } from 'twenty-shared/i18n';

const findByIdOrThrow = <TItem extends { id: string }>(
  items: TItem[] | undefined,
  id: string,
): TItem => {
  const item = items?.find((candidate) => candidate.id === id);

  if (!isDefined(item)) {
    throw new Error(doNotTranslate('Role target not found'));
  }

  return item;
};

type SettingsRoleAssignmentProps = {
  roleId: string;
  isCreateMode: boolean;
};

export const SettingsRoleAssignment = ({
  roleId,
  isCreateMode,
}: SettingsRoleAssignmentProps) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const roleTargets = useSettingsRoleTargets(roleId);

  const navigateSettings = useNavigateSettings();
  const { assignRole } = useAssignRole();
  const setSettingsPersistedRole = useSetAtomFamilyState(
    settingsPersistedRoleFamilyState,
    roleId,
  );
  const setSettingsNewRoleTargets = useSetAtomFamilyState(
    settingsNewRoleTargetsFamilyState,
    roleId,
  );

  const { data: agentsData } = useQuery(FindManyAgentsDocument);
  const { data: apiKeysData } = useQuery(GetApiKeysDocument);

  const { openDialog, closeDialog } = useDialog();
  const modalInstanceId = useWorkspaceSurfaceScopedComponentInstanceId(
    ROLE_ASSIGNMENT_CONFIRMATION_MODAL_ID,
  );
  const [selectedRoleTarget, setSelectRoleTarget] =
    useState<SettingsRoleAssignmentConfirmationModalSelectedRoleTarget | null>(
      null,
    );

  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const settingsAllRoles = useSettingsAllRoles();

  const roleMaps = buildRoleMaps(settingsAllRoles);

  const assignedWorkspaceMemberIds =
    ROLE_TARGET_CONFIG.member.getAssignedIds(roleTargets);

  const assignableWorkspaceMembers = currentWorkspaceMembers.filter(
    (member) => member.id !== currentWorkspaceMember?.id,
  );

  const allWorkspaceMembersHaveThisRole = assignableWorkspaceMembers.every(
    (member) => assignedWorkspaceMemberIds.includes(member.id),
  );

  const handleModalClose = () => {
    setSelectRoleTarget(null);
  };

  const isDialogOpened = useAtomComponentStateValue(
    isDialogOpenedComponentState,
    modalInstanceId,
  );

  const assignToPersistedRole = async ({
    entityType,
    id,
  }: SettingsRoleAssignmentConfirmationModalSelectedRoleTarget) => {
    const updatedWorkspaceMember = await assignRole({
      roleId,
      targetType: entityType,
      targetId: id,
      shouldRefetchRoles: entityType !== 'member',
    });

    if (!isDefined(updatedWorkspaceMember)) {
      return;
    }

    const { name, userEmail, userId } = updatedWorkspaceMember;

    setSettingsPersistedRole((persistedRole) =>
      isDefined(persistedRole)
        ? {
            ...persistedRole,
            workspaceMembers: [
              ...persistedRole.workspaceMembers,
              { id: updatedWorkspaceMember.id, name, userEmail, userId },
            ],
          }
        : persistedRole,
    );
  };

  const addToNewRoleTargets = ({
    entityType,
    id,
  }: SettingsRoleAssignmentConfirmationModalSelectedRoleTarget) => {
    switch (entityType) {
      case 'member': {
        const member = findByIdOrThrow(currentWorkspaceMembers, id);
        const { name, userEmail, userId, avatarUrl } = member;

        setSettingsNewRoleTargets((newRoleTargets) => ({
          ...newRoleTargets,
          workspaceMembers: [
            ...newRoleTargets.workspaceMembers,
            { id, name, userEmail, userId, avatarUrl },
          ],
        }));
        break;
      }
      case 'agent': {
        const agent = findByIdOrThrow(agentsData?.findManyAgents, id);

        setSettingsNewRoleTargets((newRoleTargets) => ({
          ...newRoleTargets,
          agents: [...newRoleTargets.agents, agent],
        }));
        break;
      }
      case 'apiKey': {
        const { name, expiresAt, revokedAt } = findByIdOrThrow(
          apiKeysData?.apiKeys,
          id,
        );

        setSettingsNewRoleTargets((newRoleTargets) => ({
          ...newRoleTargets,
          apiKeys: [
            ...newRoleTargets.apiKeys,
            { __typename: 'ApiKeyForRole', id, name, expiresAt, revokedAt },
          ],
        }));
        break;
      }
    }
  };

  const handleConfirm = async () => {
    if (!isDefined(selectedRoleTarget) || !isDialogOpened) {
      return;
    }

    if (isCreateMode) {
      addToNewRoleTargets(selectedRoleTarget);
    } else {
      await assignToPersistedRole(selectedRoleTarget);
    }

    handleModalClose();
  };

  const handleSelectEntity = (
    entity: PartialWorkspaceMember | FlatAgent | ApiKeyForRole,
    entityType: keyof typeof ROLE_TARGET_CONFIG,
  ) => {
    const config = ROLE_TARGET_CONFIG[entityType];
    const existingRole = config.getRoleMap(roleMaps).get(entity.id);
    const name = config.getName(entity as never);

    setSelectRoleTarget({
      id: entity.id,
      name,
      role: existingRole,
      entityType: entityType as 'member' | 'agent' | 'apiKey',
    });

    openDialog(modalInstanceId);
  };

  const handleRoleClick = (roleId: string) => {
    navigateSettings(SettingsPath.RoleDetail, { roleId });
    handleModalClose();
    closeDialog(modalInstanceId);
  };

  return (
    <>
      {Object.keys(ROLE_TARGET_CONFIG).map((roleTargetType) => (
        <RoleAssignmentSection
          key={roleTargetType}
          roleTargetType={roleTargetType as keyof typeof ROLE_TARGET_CONFIG}
          roleId={roleId}
          settingsDraftRole={settingsDraftRole}
          roleTargets={roleTargets}
          currentWorkspaceMember={
            roleTargetType === 'member'
              ? currentWorkspaceMember || undefined
              : undefined
          }
          onSelect={handleSelectEntity}
          allWorkspaceMembersHaveThisRole={
            roleTargetType === 'member'
              ? allWorkspaceMembersHaveThisRole
              : false
          }
        />
      ))}

      {selectedRoleTarget && (
        <SettingsRoleAssignmentConfirmationModal
          modalInstanceId={modalInstanceId}
          selectedRoleTarget={selectedRoleTarget}
          onClose={handleModalClose}
          onConfirm={handleConfirm}
          onRoleClick={handleRoleClick}
          newRoleName={settingsDraftRole.label}
        />
      )}
    </>
  );
};
