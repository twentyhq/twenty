import { fieldMetadataItemsSelector } from '@/metadata-store/states/fieldMetadataItemsSelector';
import { getInverseRelationFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/getInverseRelationFieldPermission';
import { getRoleWithUpsertedFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/getRoleWithUpsertedFieldPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { isDefined } from 'twenty-shared/utils';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const useUpsertFieldPermissionInDraftRole = (roleId: string) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const fieldMetadataItems = useAtomStateValue(fieldMetadataItemsSelector);

  const upsertFieldPermissionInDraftRole = (
    fieldPermissionToUpsert: FieldPermission,
  ) => {
    const fieldMetadataItem = fieldMetadataItems.find(
      ({ id }) => id === fieldPermissionToUpsert.fieldMetadataId,
    );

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
