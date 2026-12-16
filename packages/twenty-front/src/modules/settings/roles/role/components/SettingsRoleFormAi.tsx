import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { useActionRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useActionRolePermissionFlagConfig';
import { useRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useRolePermissionFlagConfig';
import { useSettingsRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsRolePermissionFlagConfig';
import { buildRoleSettingsFormAiIntegration } from '@/settings/roles/role/utils/buildRoleSettingsFormAiIntegration';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

type SettingsRoleFormAiProps = {
  roleId: string;
  isCreateMode: boolean;
};

export const SettingsRoleFormAi = ({
  roleId,
  isCreateMode,
}: SettingsRoleFormAiProps) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const assignmentCapabilities = {
    canBeAssignedToUsers: settingsDraftRole.canBeAssignedToUsers,
    canBeAssignedToAgents: settingsDraftRole.canBeAssignedToAgents,
    canBeAssignedToApiKeys: settingsDraftRole.canBeAssignedToApiKeys,
  };
  const standardLayoutPermissionFlags = useSettingsRolePermissionFlagConfig({
    assignmentCapabilities,
  });
  const standardLogicPermissionFlags = useActionRolePermissionFlagConfig({
    assignmentCapabilities,
  });
  const layoutPermissionFlags = useRolePermissionFlagConfig({
    permissionType: 'settings',
    standardPermissionsConfig: standardLayoutPermissionFlags,
  });
  const logicPermissionFlags = useRolePermissionFlagConfig({
    permissionType: 'tool',
    standardPermissionsConfig: standardLogicPermissionFlags,
  });

  return (
    <SettingsFormAi
      integration={buildRoleSettingsFormAiIntegration({
        role: settingsDraftRole,
        isNewRole: isCreateMode,
        layoutPermissionFlags,
        logicPermissionFlags,
        onUpdate: (update) =>
          setSettingsDraftRole((currentDraftRole) => ({
            ...currentDraftRole,
            ...update,
          })),
      })}
    />
  );
};
