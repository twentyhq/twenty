import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { SettingsRolePermissionsObjectOverrideActionContainer } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideActionContainer';
import { SettingsRolePermissionsObjectOverrideSelectContainer } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideSelectContainer';
import { OBJECT_OVERRIDE_PANEL_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverridePanelGridTemplateColumns';
import { useObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectDisabledOperations';
import { useOpenRowLevelPermissionRulePage } from '@/settings/roles/role-permissions/object-overrides/hooks/useOpenRowLevelPermissionRulePage';
import { useRowLevelPermissionRuleLabel } from '@/settings/roles/role-permissions/object-overrides/hooks/useRowLevelPermissionRuleLabel';
import { useRowLevelPermissionRulesInDraftRole } from '@/settings/roles/role-permissions/object-overrides/hooks/useRowLevelPermissionRulesInDraftRole';
import { getRecordsGrantOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantOperations';
import { getRuleWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRuleWithOperations';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { IconChevronRight } from 'twenty-ui/icon';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import {
  type RowLevelPermissionRulePredicateManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';

const StyledRuleLabelButton = styled.button`
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  font: inherit;
  min-width: 0;
  padding: 0;
  text-align: left;
  width: 100%;
`;

type SettingsRolePermissionsObjectOverrideRuleRowProps = {
  roleId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  rule: RowLevelRecordsPermissionsManifest;
  predicates: RowLevelPermissionRulePredicateManifest[];
  isEditable: boolean;
};

export const SettingsRolePermissionsObjectOverrideRuleRow = ({
  roleId,
  objectMetadataItem,
  rule,
  predicates,
  isEditable,
}: SettingsRolePermissionsObjectOverrideRuleRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getRuleLabel } = useRowLevelPermissionRuleLabel(objectMetadataItem);
  const { updateRule } = useRowLevelPermissionRulesInDraftRole({
    roleId,
    objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
  });
  const { disabledOperations, disabledOperationReasons } =
    useObjectDisabledOperations(objectMetadataItem);
  const { openRowLevelPermissionRulePage } = useOpenRowLevelPermissionRulePage({
    roleId,
    objectMetadataId: objectMetadataItem.id,
  });

  const ruleLabel = getRuleLabel(predicates);
  const hasRuleLabel = isNonEmptyString(ruleLabel);

  const ruleLabelText = hasRuleLabel ? ruleLabel : t`No condition`;

  const handleOpenRule = () =>
    openRowLevelPermissionRulePage(rule.universalIdentifier);

  return (
    <TableRow
      gridTemplateColumns={OBJECT_OVERRIDE_PANEL_GRID_TEMPLATE_COLUMNS}
      onClick={isEditable ? handleOpenRule : undefined}
    >
      <TableCell
        color={
          hasRuleLabel
            ? themeCssVariables.font.color.primary
            : themeCssVariables.font.color.tertiary
        }
        overflow="hidden"
      >
        {isEditable ? (
          <StyledRuleLabelButton
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleOpenRule();
            }}
          >
            <OverflowingTextWithTooltip
              text={ruleLabelText}
              render={<span />}
            />
          </StyledRuleLabelButton>
        ) : (
          <OverflowingTextWithTooltip text={ruleLabelText} />
        )}
      </TableCell>
      <TableCell
        padding={`0 0 0 ${themeCssVariables.spacing[2]}`}
        onClick={(event) => event.stopPropagation()}
      >
        <SettingsRolePermissionsObjectOverrideSelectContainer>
          <SettingsRolePermissionsObjectOperationsSelect
            dropdownId={`settings-role-rule-actions-${rule.universalIdentifier}`}
            selectedOperations={getRecordsGrantOperations({
              recordsGrant: rule,
              disabledOperations,
            })}
            onChange={(operations) =>
              updateRule({
                ruleUniversalIdentifier: rule.universalIdentifier,
                getUpdatedRule: (currentRule) =>
                  getRuleWithOperations({ rule: currentRule, operations }),
              })
            }
            disabled={!isEditable}
            disabledOperationReasons={disabledOperationReasons}
          />
        </SettingsRolePermissionsObjectOverrideSelectContainer>
      </TableCell>
      <TableCell
        align="right"
        color={themeCssVariables.font.color.tertiary}
        padding={`0 ${themeCssVariables.spacing[1]} 0 0`}
      >
        {isEditable && (
          <SettingsRolePermissionsObjectOverrideActionContainer>
            <IconChevronRight size={theme.icon.size.md} />
          </SettingsRolePermissionsObjectOverrideActionContainer>
        )}
      </TableCell>
    </TableRow>
  );
};
