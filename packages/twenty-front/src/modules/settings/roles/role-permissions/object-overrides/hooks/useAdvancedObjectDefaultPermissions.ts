import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAdvancedObjectsDifferingFromDefault } from '@/settings/roles/role-permissions/object-overrides/utils/getAdvancedObjectsDifferingFromDefault';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';

export const useAdvancedObjectDefaultPermissions = ({
  roleId,
  advancedObjectMetadataItems,
}: {
  roleId: string;
  advancedObjectMetadataItems: EnrichedObjectMetadataItem[];
}) => {
  const [settingsDraftRole, setSettingsDraftRole] = useAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const canUseRowLevelPermissions =
    checkIfBillingEntitlementIsEnabledOnWorkspace(
      BillingEntitlementKey.RLS,
      currentWorkspace,
    );

  const advancedObjectsChangedFromDefault =
    getAdvancedObjectsDifferingFromDefault({
      role: settingsDraftRole,
      advancedObjectMetadataItems,
      canUseRowLevelPermissions,
    });

  const resetAdvancedObjectToDefault = (
    objectMetadataItem: EnrichedObjectMetadataItem,
  ) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithDefaultAdvancedObjectPermissions({
        role: currentSettingsDraftRole,
        advancedObjectMetadataItems: [objectMetadataItem],
        canUseRowLevelPermissions,
      }),
    );

  return { advancedObjectsChangedFromDefault, resetAdvancedObjectToDefault };
};
