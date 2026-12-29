import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRoleFieldsSelect } from '@/settings/roles/role-permissions/field-permissions/components/SettingsRoleFieldsSelect';
import { useSetObjectFieldAllowedInDraftRole } from '@/settings/roles/role-permissions/field-permissions/hooks/useSetObjectFieldAllowedInDraftRole';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getObjectFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getObjectFieldsSelectState';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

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
  const { setObjectFieldAllowedInDraftRole } =
    useSetObjectFieldAllowedInDraftRole(roleId);

  const fieldsSelectState = getObjectFieldsSelectState({
    objectMetadataItem,
    fieldRestrictions: getObjectRecordsPermissions({
      role: settingsDraftRole,
      objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
    }),
    mode,
  });

  return (
    <SettingsRoleFieldsSelect
      fieldMetadataItems={fieldsSelectState.fieldMetadataItems}
      allowedFieldIds={fieldsSelectState.allowedFieldIds}
      lockedReasonByFieldId={fieldsSelectState.lockedReasonByFieldId}
      dropdownId={`settings-role-object-fields-${mode}-${objectMetadataItem.id}`}
      mode={mode}
      disabled={disabled}
      onFieldAllowedChange={({ fieldMetadataItem, isAllowed }) =>
        setObjectFieldAllowedInDraftRole({
          objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
          fieldMetadataItem,
          mode,
          isAllowed,
        })
      }
    />
  );
};
