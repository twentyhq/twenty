import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAdvancedObjectIdsDifferingFromDefault } from '@/settings/roles/role-permissions/object-overrides/utils/getAdvancedObjectIdsDifferingFromDefault';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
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

  const advancedObjectIdsChangedFromDefault =
    getAdvancedObjectIdsDifferingFromDefault({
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

  const setAllObjectsAccess = (
    allObjectsAccess: Pick<
      RoleWithPartialMembers,
      | 'canReadAllObjectRecords'
      | 'canUpdateAllObjectRecords'
      | 'canSoftDeleteAllObjectRecords'
      | 'canDestroyAllObjectRecords'
    >,
  ) =>
    setSettingsDraftRole((currentSettingsDraftRole) => {
      const changedAdvancedObjectIds = getAdvancedObjectIdsDifferingFromDefault(
        {
          role: currentSettingsDraftRole,
          advancedObjectMetadataItems,
          canUseRowLevelPermissions,
        },
      );

      return getRoleWithDefaultAdvancedObjectPermissions({
        role: { ...currentSettingsDraftRole, ...allObjectsAccess },
        advancedObjectMetadataItems: advancedObjectMetadataItems.filter(
          ({ id }) => !changedAdvancedObjectIds.includes(id),
        ),
        canUseRowLevelPermissions,
      });
    });

  return {
    advancedObjectIdsChangedFromDefault,
    resetAdvancedObjectToDefault,
    setAllObjectsAccess,
  };
};
