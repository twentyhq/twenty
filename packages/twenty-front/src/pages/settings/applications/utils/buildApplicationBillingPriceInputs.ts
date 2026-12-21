import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingPriceInput } from '~/generated-metadata/graphql';
import { type ApplicationRegistrationPriceFormValues } from '~/pages/settings/applications/types/ApplicationRegistrationPriceFormValues';

export const buildApplicationBillingPriceInputs = (
  prices: ApplicationRegistrationPriceFormValues[],
): ApplicationBillingPriceInput[] =>
  prices.map(({ universalIdentifier, label, amount, per }) => ({
    ...(isDefined(universalIdentifier) ? { universalIdentifier } : {}),
    label: label.trim(),
    amountCents: Math.round(Number(amount) * 100),
    ...(isDefined(per) ? { per } : {}),
  }));
