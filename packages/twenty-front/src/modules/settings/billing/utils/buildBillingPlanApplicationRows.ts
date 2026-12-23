import { type SettingsBillingPlanComparisonApplicationRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { getBillingPlanApplicationCell } from '@/settings/billing/utils/getBillingPlanApplicationCell';
import {
  type ApplicationBillingPrice,
  type BillingPlanApplicationPricesQuery,
  type BillingPlanKey,
} from '~/generated-metadata/graphql';

type PlanApplicationPrice =
  BillingPlanApplicationPricesQuery['billingPlanApplicationPrices'][number];

export const buildBillingPlanApplicationRows = ({
  displayedPlanKeys,
  formatAmount,
  planApplicationPrices,
}: {
  displayedPlanKeys: BillingPlanKey[];
  formatAmount: (
    price: Pick<ApplicationBillingPrice, 'amountCents' | 'currency'>,
  ) => string;
  planApplicationPrices: PlanApplicationPrice[];
}): SettingsBillingPlanComparisonApplicationRow[] => {
  const displayedPrices = planApplicationPrices.filter(({ planInclusions }) =>
    planInclusions.some(({ planKey }) => displayedPlanKeys.includes(planKey)),
  );

  return displayedPrices.map(
    ({
      applicationName,
      applicationUniversalIdentifier,
      planInclusions,
      price,
    }) => {
      const hasSeveralRows =
        displayedPrices.filter(
          (displayedPrice) =>
            displayedPrice.applicationUniversalIdentifier ===
            applicationUniversalIdentifier,
        ).length > 1;

      return {
        applicationLabel: hasSeveralRows
          ? `${applicationName} · ${price.label}`
          : applicationName,
        key: `${applicationUniversalIdentifier}-${price.universalIdentifier}`,
        plans: Object.fromEntries(
          displayedPlanKeys.map((displayedPlanKey) => [
            displayedPlanKey,
            getBillingPlanApplicationCell({
              amount: formatAmount(price),
              inclusion: planInclusions.find(
                ({ planKey }) => planKey === displayedPlanKey,
              ),
              price,
            }),
          ]),
        ),
        type: 'application',
      };
    },
  );
};
