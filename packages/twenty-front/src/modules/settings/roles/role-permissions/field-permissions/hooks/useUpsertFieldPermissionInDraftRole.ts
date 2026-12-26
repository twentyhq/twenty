import { fieldMetadataItemsSelector } from '@/metadata-store/states/fieldMetadataItemsSelector';
import { getInverseRelationFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/getInverseRelationFieldPermission';
import { getRoleWithUpsertedFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/getRoleWithUpsertedFieldPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const useUpsertFieldPermissionInDraftRole = (roleId: string) => {
  const store = useStore();
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const upsertFieldPermissionInDraftRole = (
    fieldPermissionToUpsert: FieldPermission,
  ) => {
    const fieldMetadataItem = store
      .get(fieldMetadataItemsSelector.atom)
      .find(({ id }) => id === fieldPermissionToUpsert.fieldMetadataId);

    setSettingsDraftRole((currentSettingsDraftRole) => {
      const roleWithFieldPermission = getRoleWithUpsertedFieldPermission(
        currentSettingsDraftRole,
        fieldPermissionToUpsert,
      );
      const inverseRelationFieldPermission = isDefined(fieldMetadataItem)
        ? getInverseRelationFieldPermission({
            fieldPermission: fieldPermissionToUpsert,
            fieldMetadataItem,
            fieldPermissions: roleWithFieldPermission.fieldPermissions ?? [],
          })
        : undefined;

      return isDefined(inverseRelationFieldPermission)
        ? getRoleWithUpsertedFieldPermission(
            roleWithFieldPermission,
            inverseRelationFieldPermission,
          )
        : roleWithFieldPermission;
    });
  };

  return {
    upsertFieldPermissionInDraftRole,
  };
};
