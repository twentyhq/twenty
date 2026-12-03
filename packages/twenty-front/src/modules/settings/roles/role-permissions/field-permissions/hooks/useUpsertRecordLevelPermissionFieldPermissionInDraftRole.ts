import { getRoleWithUpsertedRecordLevelPermissionFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/getRoleWithUpsertedRecordLevelPermissionFieldPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const useUpsertRecordLevelPermissionFieldPermissionInDraftRole = (
  roleId: string,
) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const upsertRecordLevelPermissionFieldPermissionInDraftRole = (
    fieldPermissionToUpsert: FieldPermission,
  ) => {
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithUpsertedRecordLevelPermissionFieldPermission({
        role: currentSettingsDraftRole,
        fieldPermissionToUpsert,
      }),
    );
  };

  return { upsertRecordLevelPermissionFieldPermissionInDraftRole };
};
