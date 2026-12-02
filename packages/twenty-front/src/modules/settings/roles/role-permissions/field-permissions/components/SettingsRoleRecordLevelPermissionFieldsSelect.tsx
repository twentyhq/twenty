import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRoleFieldsSelect } from '@/settings/roles/role-permissions/field-permissions/components/SettingsRoleFieldsSelect';
import { useUpsertRecordLevelPermissionFieldPermissionInDraftRole } from '@/settings/roles/role-permissions/field-permissions/hooks/useUpsertRecordLevelPermissionFieldPermissionInDraftRole';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getFieldPermissionWithAllowedChange } from '@/settings/roles/role-permissions/field-permissions/utils/getFieldPermissionWithAllowedChange';
import { getRecordLevelPermissionFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getRecordLevelPermissionFieldsSelectState';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { styled } from '@linaria/react';
import { v4 } from 'uuid';

const FIELDS_SELECT_WIDTH = 200;

const StyledFieldsSelectContainer = styled.div`
  width: ${FIELDS_SELECT_WIDTH}px;
`;

type SettingsRoleRecordLevelPermissionFieldsSelectProps = {
  roleId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  rowLevelPermissionPredicateGroupId: string;
  mode: SettingsRoleFieldsSelectMode;
  disabled: boolean;
};

export const SettingsRoleRecordLevelPermissionFieldsSelect = ({
  roleId,
  objectMetadataItem,
  rowLevelPermissionPredicateGroupId,
  mode,
  disabled,
}: SettingsRoleRecordLevelPermissionFieldsSelectProps) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const { upsertRecordLevelPermissionFieldPermissionInDraftRole } =
    useUpsertRecordLevelPermissionFieldPermissionInDraftRole(roleId);

  const recordLevelPermissionFieldPermissions = (
    settingsDraftRole.rowLevelPermissionFieldPermissions ?? []
  ).filter(
    (fieldPermission) =>
      fieldPermission.rowLevelPermissionPredicateGroupId ===
      rowLevelPermissionPredicateGroupId,
  );

  const fieldsSelectState = getRecordLevelPermissionFieldsSelectState({
    objectMetadataItem,
    roleFieldPermissions: settingsDraftRole.fieldPermissions ?? [],
    recordLevelPermissionFieldPermissions,
    mode,
  });

  if (
    disabled &&
    fieldsSelectState.allowedFieldIds.length ===
      fieldsSelectState.fieldMetadataItems.length
  ) {
    return null;
  }

  const handleFieldAllowedChange = ({
    fieldMetadataId,
    isAllowed,
  }: {
    fieldMetadataId: string;
    isAllowed: boolean;
  }) => {
    upsertRecordLevelPermissionFieldPermissionInDraftRole(
      getFieldPermissionWithAllowedChange({
        fieldPermission: recordLevelPermissionFieldPermissions.find(
          (fieldPermission) =>
            fieldPermission.fieldMetadataId === fieldMetadataId,
        ) ?? {
          id: v4(),
          fieldMetadataId,
          objectMetadataId: objectMetadataItem.id,
          roleId,
          rowLevelPermissionPredicateGroupId,
        },
        mode,
        isAllowed,
      }),
    );
  };

  return (
    <StyledFieldsSelectContainer>
      <SettingsRoleFieldsSelect
        fieldMetadataItems={fieldsSelectState.fieldMetadataItems}
        allowedFieldIds={fieldsSelectState.allowedFieldIds}
        lockedReasonByFieldId={fieldsSelectState.lockedReasonByFieldId}
        dropdownId={`settings-role-record-level-permission-fields-${mode}-${rowLevelPermissionPredicateGroupId}`}
        mode={mode}
        disabled={disabled}
        onFieldAllowedChange={handleFieldAllowedChange}
      />
    </StyledFieldsSelectContainer>
  );
};
