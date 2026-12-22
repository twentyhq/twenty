import { SettingsBillingPlanComparisonTable } from '@/settings/billing/components/internal/SettingsBillingPlanComparisonTable';
import { useHandleCheckoutSession } from '@/settings/billing/hooks/useHandleCheckoutSession';
import { type SettingsBillingComparedPlan } from '@/settings/billing/types/SettingsBillingComparedPlan';
import {
  type SettingsBillingPlanInterval,
  type SettingsBillingPlanPrices,
} from '@/settings/billing/types/SettingsBillingPlanComparison';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

type SettingsBillingPlansWithoutSubscriptionProps = {
  billingInterval: SettingsBillingPlanInterval;
  comparedPlanKeys: BillingPlanKey[];
  onBillingIntervalChange: (
    billingInterval: SettingsBillingPlanInterval,
  ) => void;
  planPrices: SettingsBillingPlanPrices;
};

export const SettingsBillingPlansWithoutSubscription = ({
  billingInterval,
  comparedPlanKeys,
  onBillingIntervalChange,
  planPrices,
}: SettingsBillingPlansWithoutSubscriptionProps) => {
  const { t } = useLingui();
  const [checkoutPlanKey, setCheckoutPlanKey] = useState<BillingPlanKey | null>(
    null,
  );
  const { handleCheckoutSession, isSubmitting } = useHandleCheckoutSession({
    recurringInterval: billingInterval,
    requirePaymentMethod: true,
    successUrlPath: getSettingsPath(SettingsPath.Billing),
  });

  const comparedPlans: SettingsBillingComparedPlan[] = comparedPlanKeys.map(
    (planKey) => ({
      planKey,
      action: {
        color: 'accent',
        disabled: isSubmitting,
        isLoading: isSubmitting && checkoutPlanKey === planKey,
        onClick: () => {
          setCheckoutPlanKey(planKey);
          void handleCheckoutSession(planKey);
        },
        title: t`Choose plan`,
        variant: 'solid',
      },
    }),
  );

  return (
    <SettingsPageContainer overflow="visible">
      <SettingsBillingPlanComparisonTable
        billingInterval={billingInterval}
        comparedPlans={comparedPlans}
        onBillingIntervalChange={onBillingIntervalChange}
        planPrices={planPrices}
      />
    </SettingsPageContainer>
  );
};
