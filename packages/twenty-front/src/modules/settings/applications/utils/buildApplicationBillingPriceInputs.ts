import { isDefined } from 'twenty-shared/utils';

import { type ApplicationRegistrationPriceFormValues } from '@/settings/applications/types/ApplicationRegistrationPriceFormValues';
import { convertApplicationBillingPriceAmountToCents } from '@/settings/applications/utils/convertApplicationBillingPriceAmountToCents';
import { type ApplicationBillingPriceInput } from '~/generated-metadata/graphql';

export const buildApplicationBillingPriceInputs = (
  prices: ApplicationRegistrationPriceFormValues[],
): ApplicationBillingPriceInput[] =>
  prices.map(({ universalIdentifier, label, amount, per }) => ({
    ...(isDefined(universalIdentifier) ? { universalIdentifier } : {}),
    label: label.trim(),
    amountCents: convertApplicationBillingPriceAmountToCents(amount),
    ...(isDefined(per) ? { per } : {}),
  }));
