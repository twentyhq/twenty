import { type ApplicationBillingPrice } from '~/generated-metadata/graphql';
import { type ApplicationRegistrationPriceFormValues } from '@/settings/applications/types/ApplicationRegistrationPriceFormValues';

export const buildApplicationRegistrationPriceFormValues = ({
  label,
  amountCents,
  per,
}: Pick<
  ApplicationBillingPrice,
  'label' | 'amountCents' | 'per'
>): ApplicationRegistrationPriceFormValues => ({
  label,
  amount: String(amountCents / 100),
  per: per ?? null,
});
