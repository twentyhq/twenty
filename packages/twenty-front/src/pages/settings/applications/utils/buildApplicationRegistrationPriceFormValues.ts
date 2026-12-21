import { type ApplicationBillingPrice } from '~/generated-metadata/graphql';
import { type ApplicationRegistrationPriceFormValues } from '~/pages/settings/applications/types/ApplicationRegistrationPriceFormValues';

export const buildApplicationRegistrationPriceFormValues = (
  billingPrices: Pick<
    ApplicationBillingPrice,
    'universalIdentifier' | 'label' | 'amountCents' | 'per'
  >[],
): ApplicationRegistrationPriceFormValues[] =>
  billingPrices.map(({ universalIdentifier, label, amountCents, per }) => ({
    universalIdentifier,
    label,
    amount: String(amountCents / 100),
    per: per ?? null,
  }));
