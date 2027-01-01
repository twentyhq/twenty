import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsRoleFieldsSelect } from '@/settings/roles/role-permissions/field-permissions/components/SettingsRoleFieldsSelect';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getNextFieldRestriction } from '@/settings/roles/role-permissions/field-permissions/utils/getNextFieldRestriction';
import { getRecordLevelPermissionFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getRecordLevelPermissionFieldsSelectState';
import { getWithFieldRestriction } from '@/settings/roles/role-permissions/field-permissions/utils/getWithFieldRestriction';
import { useRowLevelPermissionRulesInDraftRole } from '@/settings/roles/role-permissions/object-overrides/hooks/useRowLevelPermissionRulesInDraftRole';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { styled } from '@linaria/react';
import { type RowLevelRecordsPermissionsManifest } from 'twenty-shared/application';

const FIELDS_SELECT_WIDTH = 200;

const StyledFieldsSelectContainer = styled.div`
  width: ${FIELDS_SELECT_WIDTH}px;
`;

type SettingsRoleRecordLevelPermissionFieldsSelectProps = {
  roleId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  rule: RowLevelRecordsPermissionsManifest;
  mode: SettingsRoleFieldsSelectMode;
  disabled: boolean;
};

export const SettingsRoleRecordLevelPermissionFieldsSelect = ({
  roleId,
  objectMetadataItem,
  rule,
  mode,
  disabled,
}: SettingsRoleRecordLevelPermissionFieldsSelectProps) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const { universalIdentifier: objectUniversalIdentifier } = objectMetadataItem;
  const { updateRule } = useRowLevelPermissionRulesInDraftRole({
    roleId,
    objectUniversalIdentifier,
  });

  const fieldsSelectState = getRecordLevelPermissionFieldsSelectState({
    objectMetadataItem,
    objectFieldRestrictions: getObjectRecordsPermissions({
      role: settingsDraftRole,
      objectUniversalIdentifier,
    }),
    ruleFieldRestrictions: rule,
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
    fieldMetadataItem: { universalIdentifier: fieldUniversalIdentifier },
    isAllowed,
  }: {
    fieldMetadataItem: FieldMetadataItem;
    isAllowed: boolean;
  }) =>
    updateRule({
      ruleUniversalIdentifier: rule.universalIdentifier,
      getUpdatedRule: (currentRule) =>
        getWithFieldRestriction({
          fieldRestrictions: currentRule,
          fieldUniversalIdentifier,
          ...getNextFieldRestriction({
            fieldRestrictions: currentRule,
            fieldUniversalIdentifier,
            mode,
            isAllowed,
          }),
        }),
    });

  return (
    <StyledFieldsSelectContainer>
      <SettingsRoleFieldsSelect
        fieldMetadataItems={fieldsSelectState.fieldMetadataItems}
        allowedFieldIds={fieldsSelectState.allowedFieldIds}
        lockedReasonByFieldId={fieldsSelectState.lockedReasonByFieldId}
        dropdownId={`settings-role-record-level-permission-fields-${mode}-${rule.universalIdentifier}`}
        mode={mode}
        disabled={disabled}
        onFieldAllowedChange={handleFieldAllowedChange}
      />
    </StyledFieldsSelectContainer>
  );
};
