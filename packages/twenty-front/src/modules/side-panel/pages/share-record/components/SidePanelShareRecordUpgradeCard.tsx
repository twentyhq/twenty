import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { SettingsEnterpriseFeatureGateCard } from '@/settings/components/SettingsEnterpriseFeatureGateCard';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  flex-shrink: 0;
  padding: ${themeCssVariables.spacing[3]};
`;

export const SidePanelShareRecordUpgradeCard = () => {
  const { t } = useLingui();
  const sharingPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.RECORD_SHARING,
  );

  return (
    <StyledContainer>
      <SettingsEnterpriseFeatureGateCard
        entitlementKey={BillingEntitlementKey.RECORD_SHARING}
        description={t`Upgrade to ${sharingPlanLabel} to add people or roles.`}
      />
    </StyledContainer>
  );
};
