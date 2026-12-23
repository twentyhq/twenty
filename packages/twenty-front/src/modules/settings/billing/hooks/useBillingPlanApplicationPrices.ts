import { useQuery } from '@apollo/client/react';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  BillingPlanApplicationPricesDocument,
  FeatureFlagKey,
} from '~/generated-metadata/graphql';

export const useBillingPlanApplicationPrices = () => {
  const isApplicationRegistrationPricingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
  );
  const { data } = useQuery(BillingPlanApplicationPricesDocument, {
    skip: !isApplicationRegistrationPricingEnabled,
  });

  return {
    planApplicationPrices: isApplicationRegistrationPricingEnabled
      ? (data?.billingPlanApplicationPrices ?? [])
      : undefined,
  };
};
