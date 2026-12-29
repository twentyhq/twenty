import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useOpenRowLevelPermissionRulePage } from '@/settings/roles/role-permissions/object-overrides/hooks/useOpenRowLevelPermissionRulePage';
import { useRowLevelPermissionRulesInDraftRole } from '@/settings/roles/role-permissions/object-overrides/hooks/useRowLevelPermissionRulesInDraftRole';
import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { OrganizationAdornment } from '@/settings/enterprise/components/OrganizationAdornment';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

type SettingsRolePermissionsObjectOverrideNewRuleButtonProps = {
  roleId: string;
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'universalIdentifier' | 'labelPlural'
  >;
  hasFullObjectAccess: boolean;
};

export const SettingsRolePermissionsObjectOverrideNewRuleButton = ({
  roleId,
  objectMetadataItem,
  hasFullObjectAccess,
}: SettingsRolePermissionsObjectOverrideNewRuleButtonProps) => {
  const { t } = useLingui();
  const rowLevelPermissionsPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.RLS,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const hasRowLevelPermissionsEntitlement =
    checkIfBillingEntitlementIsEnabledOnWorkspace(
      BillingEntitlementKey.RLS,
      currentWorkspace,
    );
  const { createRule } = useRowLevelPermissionRulesInDraftRole({
    roleId,
    objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
  });
  const { openRowLevelPermissionRulePage } = useOpenRowLevelPermissionRulePage({
    roleId,
    objectMetadataId: objectMetadataItem.id,
  });

  const objectLabelPlural = objectMetadataItem.labelPlural.toLocaleLowerCase();

  const handleClick = () => {
    openRowLevelPermissionRulePage(createRule());
  };

  const isFullAccessTooltipShown =
    hasRowLevelPermissionsEntitlement && hasFullObjectAccess;

  return (
    <StyledContainer>
      {!hasRowLevelPermissionsEntitlement && (
        <OrganizationAdornment
          entitlementKey={BillingEntitlementKey.RLS}
          tooltipContent={t`Upgrade to ${rowLevelPermissionsPlanLabel} to add record-level permissions`}
        />
      )}
      <Tooltip
        content={t`Record-level permissions only add access, and this role already has full access to ${objectLabelPlural}`}
        side="bottom"
        positionMethod="fixed"
        delay={TooltipDelay.shortDelay}
        disabled={!isFullAccessTooltipShown}
      >
        <span tabIndex={isFullAccessTooltipShown ? 0 : undefined}>
          <Button
            size="sm"
            variant="outline"
            startIcon={<IconPlus />}
            disabled={hasFullObjectAccess || !hasRowLevelPermissionsEntitlement}
            onClick={handleClick}
          >
            {t`New record-level permission`}
          </Button>
        </span>
      </Tooltip>
    </StyledContainer>
  );
};
