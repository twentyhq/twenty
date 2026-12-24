import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';

const PER_LABELS: Record<
  NonNullable<ApplicationBillingPriceDTO['per']>,
  string
> = {
  CONNECTED_ACCOUNT: ' per connected account',
  WORKSPACE_MEMBER: ' per member',
};

export const formatApplicationBillingPrice = ({
  amountCents,
  currency,
  per,
  freeQuantity,
}: Pick<
  ApplicationBillingPriceDTO,
  'amountCents' | 'currency' | 'per' | 'freeQuantity'
>): string =>
  `${new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(
    amountCents / 100,
  )} / month${isDefined(per) ? PER_LABELS[per] : ''}${
    isDefined(freeQuantity) ? ` (first ${freeQuantity} free)` : ''
  }`;
