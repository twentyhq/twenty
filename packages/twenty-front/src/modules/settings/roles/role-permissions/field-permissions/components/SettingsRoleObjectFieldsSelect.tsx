import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRoleFieldsSelect } from '@/settings/roles/role-permissions/field-permissions/components/SettingsRoleFieldsSelect';
import { useUpsertFieldPermissionInDraftRole } from '@/settings/roles/role-permissions/field-permissions/hooks/useUpsertFieldPermissionInDraftRole';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getFieldPermissionWithAllowedChange } from '@/settings/roles/role-permissions/field-permissions/utils/getFieldPermissionWithAllowedChange';
import { getObjectFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getObjectFieldsSelectState';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { v4 } from 'uuid';

type SettingsRoleObjectFieldsSelectProps = {
  roleId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  mode: SettingsRoleFieldsSelectMode;
  disabled: boolean;
};

export const SettingsRoleObjectFieldsSelect = ({
  roleId,
  objectMetadataItem,
  mode,
  disabled,
}: SettingsRoleObjectFieldsSelectProps) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const { upsertFieldPermissionInDraftRole } =
    useUpsertFieldPermissionInDraftRole(roleId);

  const fieldPermissions = settingsDraftRole.fieldPermissions ?? [];

  const fieldsSelectState = getObjectFieldsSelectState({
    objectMetadataItem,
    fieldPermissions,
    mode,
  });

  const handleFieldAllowedChange = ({
    fieldMetadataId,
    isAllowed,
  }: {
    fieldMetadataId: string;
    isAllowed: boolean;
  }) => {
    upsertFieldPermissionInDraftRole(
      getFieldPermissionWithAllowedChange({
        fieldPermission: fieldPermissions.find(
          (fieldPermission) =>
            fieldPermission.fieldMetadataId === fieldMetadataId,
        ) ?? {
          id: v4(),
          fieldMetadataId,
          objectMetadataId: objectMetadataItem.id,
          roleId,
        },
        mode,
        isAllowed,
      }),
    );
  };

  return (
    <SettingsRoleFieldsSelect
      fieldMetadataItems={fieldsSelectState.fieldMetadataItems}
      allowedFieldIds={fieldsSelectState.allowedFieldIds}
      lockedReasonByFieldId={fieldsSelectState.lockedReasonByFieldId}
      dropdownId={`settings-role-object-fields-${mode}-${objectMetadataItem.id}`}
      mode={mode}
      disabled={disabled}
      onFieldAllowedChange={handleFieldAllowedChange}
    />
  );
};
