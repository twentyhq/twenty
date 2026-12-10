/* @license Enterprise */

import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';

import { SettingsEnterpriseFeatureGateCard } from '@/settings/components/SettingsEnterpriseFeatureGateCard';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRoleRuleConditionFilterBuilder } from '@/settings/roles/role-permissions/rule-conditions/components/SettingsRoleRuleConditionFilterBuilder';
import { themeCssVariables } from 'twenty-ui/theme';
import { OrganizationAdornment } from '@/settings/enterprise/components/OrganizationAdornment';
import { useLingui } from '@lingui/react/macro';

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
  const objectLabelPlural = objectMetadataItem.labelPlural.toLocaleLowerCase();

  if (!hasOrganizationPlan) {
    return (
      <Section.Root>
        <Section.Header
          title={t`Condition`}
          description={t`Which ${objectLabelPlural} this record-level permission applies to. Me is the person viewing.`}
          actions={<OrganizationAdornment />}
        />
        <SettingsEnterpriseFeatureGateCard
          title={t`Organization feature`}
          description={t`Upgrade to Organization to set record-level conditions.`}
          buttonTitle={t`Activate`}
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
