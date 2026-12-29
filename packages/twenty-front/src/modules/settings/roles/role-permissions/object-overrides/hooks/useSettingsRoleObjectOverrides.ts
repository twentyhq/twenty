import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { getRoleWithoutObjectOverride } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithoutObjectOverride';
import { getObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectDisabledOperations';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { settingsRoleExpandedObjectOverrideIdsFamilyState } from '@/settings/roles/states/settingsRoleExpandedObjectOverrideIdsFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

export const useSettingsRoleObjectOverrides = (roleId: string) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsRoleExpandedObjectOverrideIds = useSetAtomFamilyState(
    settingsRoleExpandedObjectOverrideIdsFamilyState,
    roleId,
  );

  const addObjectOverride = (
    objectMetadataItem: Pick<
      EnrichedObjectMetadataItem,
      'id' | 'universalIdentifier' | 'disabledObjectPermissionActions'
    >,
  ) => {
    const objectUniversalIdentifier = objectMetadataItem.universalIdentifier;

    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithObjectOperations({
        role: currentSettingsDraftRole,
        objectUniversalIdentifier,
        operations: getObjectOperations({
          role: currentSettingsDraftRole,
          objectUniversalIdentifier,
          disabledOperations: getObjectDisabledOperations(objectMetadataItem),
        }),
      }),
    );
    setSettingsRoleExpandedObjectOverrideIds([objectMetadataItem.id]);
  };

  const toggleObjectOverrideExpanded = (objectMetadataId: string) => {
    setSettingsRoleExpandedObjectOverrideIds((currentIds) =>
      currentIds.includes(objectMetadataId)
        ? currentIds.filter((id) => id !== objectMetadataId)
        : [objectMetadataId],
    );
  };

  const removeObjectOverride = (
    objectMetadataItem: Pick<
      EnrichedObjectMetadataItem,
      'id' | 'universalIdentifier'
    >,
  ) => {
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithoutObjectOverride({
        role: currentSettingsDraftRole,
        objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
      }),
    );
    setSettingsRoleExpandedObjectOverrideIds((currentIds) =>
      currentIds.filter((id) => id !== objectMetadataItem.id),
    );
  };

  const setObjectOperations = ({
    objectUniversalIdentifier,
    operations,
  }: {
    objectUniversalIdentifier: string;
    operations: SettingsRoleObjectPermissionKey[];
  }) => {
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithObjectOperations({
        role: currentSettingsDraftRole,
        objectUniversalIdentifier,
        operations,
      }),
    );
  };

  return {
    addObjectOverride,
    setObjectOperations,
    toggleObjectOverrideExpanded,
    removeObjectOverride,
  };
};
