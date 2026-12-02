import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRolePermissionsObjectFieldsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectFieldsSelect';
import { styled } from '@linaria/react';

const FIELDS_SELECT_WIDTH = 200;

const StyledFieldsSelectContainer = styled.div`
  width: ${FIELDS_SELECT_WIDTH}px;

  &:empty {
    display: none;
  }
`;

type SettingsRoleRuleAllowsFieldsSelectProps = {
  roleId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  mode: 'read' | 'update';
  rowLevelPermissionPredicateGroupId: string | undefined;
  disabled: boolean;
};

export const SettingsRoleRuleAllowsFieldsSelect = ({
  roleId,
  objectMetadataItem,
  mode,
  rowLevelPermissionPredicateGroupId,
  disabled,
}: SettingsRoleRuleAllowsFieldsSelectProps) => (
  <StyledFieldsSelectContainer>
    <SettingsRolePermissionsObjectFieldsSelect
      roleId={roleId}
      objectMetadataItem={objectMetadataItem}
      mode={mode}
      rowLevelPermissionPredicateGroupId={rowLevelPermissionPredicateGroupId}
      disabled={disabled}
      shouldHideWhenDisabledWithAllFields
    />
  </StyledFieldsSelectContainer>
);
