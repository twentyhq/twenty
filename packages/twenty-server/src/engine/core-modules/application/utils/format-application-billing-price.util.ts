import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';

export const formatApplicationBillingPrice = ({
  amountCents,
  currency,
}: Pick<ApplicationBillingPriceDTO, 'amountCents' | 'currency'>): string =>
  `${new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(
    amountCents / 100,
  )} / month`;
