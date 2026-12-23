import { t } from '@lingui/core/macro';
import { type ApplicationProposal } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconCreditCard, IconPlug } from 'twenty-ui/icon';

import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import {
  type ApplicationBillingOperationAmount,
  ApplicationBillingPriceUnit,
} from '~/generated-metadata/graphql';

type ProposedBillingPrice = ApplicationProposal['billingPrices'][number];

type BillingPrice = Omit<ProposedBillingPrice, 'per'> &
  Partial<Pick<ProposedBillingPrice, 'per'>>;

type BillingOperationAmount = Pick<
  ApplicationBillingOperationAmount,
  'label' | 'creditsPerUnitMicro'
>;

const getPriceLabel = ({
  price,
  per,
  freeQuantity,
}: {
  price: string;
} & Pick<BillingPrice, 'per' | 'freeQuantity'>): string => {
  switch (per) {
    case ApplicationBillingPriceUnit.CONNECTED_ACCOUNT:
      return isDefined(freeQuantity)
        ? t`Bill your workspace ${price} per account, first ${freeQuantity} free`
        : t`Bill your workspace ${price} per account`;
    case ApplicationBillingPriceUnit.WORKSPACE_MEMBER:
      return isDefined(freeQuantity)
        ? t`Bill your workspace ${price} per member, first ${freeQuantity} free`
        : t`Bill your workspace ${price} per member`;
    default:
      return t`Bill your workspace ${price}`;
  }
};

export const buildApplicationBillingSummary = ({
  billsCredits,
  billingPrices,
  billingOperationAmounts = [],
  formatAmount,
  formatCredits,
}: {
  billsCredits: boolean;
  billingPrices: BillingPrice[];
  billingOperationAmounts?: BillingOperationAmount[];
  formatAmount: (
    price: Pick<BillingPrice, 'amountCents' | 'currency'>,
  ) => string;
  formatCredits: (creditsPerUnitMicro: number) => string;
}): PermissionSummaryItem[] => [
  ...billingPrices.map((billingPrice) => {
    const amount = formatAmount(billingPrice);
    const price = t`${amount} / month`;

    return {
      Icon: IconCreditCard,
      label: getPriceLabel({
        price,
        per: billingPrice.per,
        freeQuantity: billingPrice.freeQuantity,
      }),
      emphasis: price,
    };
  }),
  ...(billingPrices.some(
    ({ per }) => per === ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
  )
    ? [{ Icon: IconPlug, label: t`Let members connect their own accounts` }]
    : []),
  ...(billsCredits
    ? [{ Icon: IconCreditCard, label: t`Bill credits to your workspace` }]
    : []),
  // A default, not a cap: an amount the application sends with a charge is billed instead
  ...billingOperationAmounts.flatMap(({ label, creditsPerUnitMicro }) => {
    if (!isDefined(creditsPerUnitMicro)) {
      return [];
    }

    const credits = formatCredits(creditsPerUnitMicro);

    return [
      {
        Icon: IconCreditCard,
        label: t`${label}: ${credits} per unit by default`,
        emphasis: credits,
      },
    ];
  }),
];
