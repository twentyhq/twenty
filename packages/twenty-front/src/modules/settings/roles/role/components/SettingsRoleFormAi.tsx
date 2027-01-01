import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { useTwentyStandardApplicationId } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyStandardApplicationId';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { buildRoleSettingsFormAiIntegration } from '@/settings/roles/role/utils/buildRoleSettingsFormAiIntegration';
import { getNewRoleWithUpdate } from '@/settings/roles/role/utils/getNewRoleWithUpdate';
import { useSettingsRoleTargets } from '@/settings/roles/hooks/useSettingsRoleTargets';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';
import {
  BillingEntitlementKey,
  FeatureFlagKey,
} from '~/generated-metadata/graphql';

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
  const roleTargets = useSettingsRoleTargets(roleId);
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const canUseRowLevelPermissions =
    checkIfBillingEntitlementIsEnabledOnWorkspace(
      BillingEntitlementKey.RLS,
      currentWorkspace,
    );
  const {
    objectMetadataItemsThatCanHavePermission,
    advancedObjectMetadataItems,
  } = useObjectMetadataItemsThatCanHavePermission();
  const permissionFlags = useSettingsPermissionFlags();
  const twentyStandardApplicationId = useTwentyStandardApplicationId();
  const getTwentyPermissionFlags = (permissionType: string) =>
    getRolePermissionFlags({
      permissionFlags,
      role: settingsDraftRole,
      applicationId: twentyStandardApplicationId,
      permissionType,
    });

  return (
    <SettingsFormAi
      integration={buildRoleSettingsFormAiIntegration({
        role: settingsDraftRole,
        roleTargets,
        isNewRole: isCreateMode,
        settingsPagePermissionFlags: getTwentyPermissionFlags('settings'),
        actionPermissionFlags: getTwentyPermissionFlags('tool'),
        applications: getPermissionApplications(currentWorkspace),
        objectMetadataItems: objectMetadataItemsThatCanHavePermission,
        isAiChatInboxEnabled,
        onUpdate: (update) =>
          setSettingsDraftRole((currentDraftRole) =>
            isCreateMode
              ? getNewRoleWithUpdate({
                  role: currentDraftRole,
                  update,
                  advancedObjectMetadataItems,
                  canUseRowLevelPermissions,
                })
              : { ...currentDraftRole, ...update },
          ),
      })}
    />
  );
};
