import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingPrice } from '~/generated-metadata/graphql';
import { type ApplicationRegistrationPriceFormValues } from '@/settings/applications/types/ApplicationRegistrationPriceFormValues';

export const buildApplicationRegistrationPriceFormValues = ({
  label,
  amountCents,
  per,
  freeQuantity,
}: Pick<
  ApplicationBillingPrice,
  'label' | 'amountCents' | 'per' | 'freeQuantity'
>): ApplicationRegistrationPriceFormValues => ({
  label,
  amount: String(amountCents / 100),
  per: per ?? null,
  freeQuantity: isDefined(freeQuantity) ? String(freeQuantity) : '',
});
