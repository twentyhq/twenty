/* @license Enterprise */

import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';

import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { SettingsEnterpriseFeatureGateCard } from '@/settings/components/SettingsEnterpriseFeatureGateCard';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRoleRuleConditionFilterBuilder } from '@/settings/roles/role-permissions/rule-conditions/components/SettingsRoleRuleConditionFilterBuilder';
import { themeCssVariables } from 'twenty-ui/theme';
import { OrganizationAdornment } from '@/settings/enterprise/components/OrganizationAdornment';
import { useLingui } from '@lingui/react/macro';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';

const StyledContent = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

type SettingsRoleRuleConditionsSectionProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  roleId: string;
  rowLevelPermissionRuleId: string;
  hasOrganizationPlan: boolean;
};

export const SettingsRoleRuleConditionsSection = ({
  objectMetadataItem,
  roleId,
  rowLevelPermissionRuleId,
  hasOrganizationPlan,
}: SettingsRoleRuleConditionsSectionProps) => {
  const { t } = useLingui();
  const rowLevelPermissionsPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.RLS,
  );
  const objectLabelPlural = objectMetadataItem.labelPlural.toLocaleLowerCase();

  if (!hasOrganizationPlan) {
    return (
      <Section.Root>
        <Section.Header
          title={t`Condition`}
          description={t`Which ${objectLabelPlural} this record-level permission applies to. Me is the person viewing.`}
          actions={
            <OrganizationAdornment entitlementKey={BillingEntitlementKey.RLS} />
          }
        />
        <SettingsEnterpriseFeatureGateCard
          entitlementKey={BillingEntitlementKey.RLS}
          description={t`Upgrade to ${rowLevelPermissionsPlanLabel} to set record-level conditions.`}
        />
      </Section.Root>
    );
  }

  return (
    <Section.Root>
      <Section.Header
        title={t`Condition`}
        description={t`Which ${objectLabelPlural} this record-level permission applies to. Me is the person viewing.`}
      />
      <StyledContent>
        <SettingsRoleRuleConditionFilterBuilder
          roleId={roleId}
          rowLevelPermissionRuleId={rowLevelPermissionRuleId}
          objectMetadataItem={objectMetadataItem}
        />
      </StyledContent>
    </Section.Root>
  );
};
