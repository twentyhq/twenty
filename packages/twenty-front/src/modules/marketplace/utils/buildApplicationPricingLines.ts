import { plural, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  type ApplicationBillingPrice,
  ApplicationBillingPriceUnit,
  type ApplicationPlanPriceInclusion,
} from '~/generated-metadata/graphql';

type BillingPrice = Pick<
  ApplicationBillingPrice,
  'universalIdentifier' | 'amountCents' | 'currency' | 'per' | 'freeQuantity'
>;

type PlanPriceInclusion = Omit<ApplicationPlanPriceInclusion, '__typename'>;

const getPriceLabel = ({
  amount,
  per,
}: {
  amount: string;
  per: BillingPrice['per'];
}): string => {
  switch (per) {
    case ApplicationBillingPriceUnit.CONNECTED_ACCOUNT:
      return t`${amount} / month per account`;
    case ApplicationBillingPriceUnit.WORKSPACE_MEMBER:
      return t`${amount} / month per member`;
    default:
      return t`${amount} / month`;
  }
};

const getPlanQuantityLines = ({
  per,
  inclusion: { includedPerWorkspaceMember, includedPerWorkspace },
}: {
  per: BillingPrice['per'];
  inclusion: PlanPriceInclusion;
}): string[] => {
  if (per === ApplicationBillingPriceUnit.WORKSPACE_MEMBER) {
    return isDefined(includedPerWorkspace)
      ? [
          plural(includedPerWorkspace, {
            one: 'Your plan includes # member',
            other: 'Your plan includes # members',
          }),
        ]
      : [];
  }

  return [
    ...(isDefined(includedPerWorkspaceMember)
      ? [
          plural(includedPerWorkspaceMember, {
            one: 'Your plan includes # account per member',
            other: 'Your plan includes # accounts per member',
          }),
        ]
      : []),
    ...(isDefined(includedPerWorkspace)
      ? [
          plural(includedPerWorkspace, {
            one: 'Your plan includes # account for the workspace',
            other: 'Your plan includes # accounts for the workspace',
          }),
        ]
      : []),
  ];
};

export const buildApplicationPricingLines = ({
  billsCredits,
  billingPrices,
  planPriceInclusions,
  formatAmount,
}: {
  billsCredits: boolean;
  billingPrices: BillingPrice[];
  planPriceInclusions: PlanPriceInclusion[];
  formatAmount: (
    price: Pick<BillingPrice, 'amountCents' | 'currency'>,
  ) => string;
}): string[] => {
  const priceLines = billingPrices.flatMap((billingPrice) => {
    const { universalIdentifier, per, freeQuantity } = billingPrice;
    const priceLabel = getPriceLabel({
      amount: formatAmount(billingPrice),
      per,
    });
    const inclusion = planPriceInclusions.find(
      ({ priceUniversalIdentifier }) =>
        priceUniversalIdentifier === universalIdentifier,
    );

    if (inclusion?.isFullyIncluded === true) {
      return [t`${priceLabel}, included in your plan`];
    }

    return [
      isDefined(freeQuantity)
        ? t`${priceLabel}, first ${freeQuantity} free`
        : priceLabel,
      ...(isDefined(inclusion) ? getPlanQuantityLines({ per, inclusion }) : []),
    ];
  });

  return priceLines.length > 0 && billsCredits
    ? [...priceLines, t`Also uses credits from your workspace`]
    : priceLines;
};
