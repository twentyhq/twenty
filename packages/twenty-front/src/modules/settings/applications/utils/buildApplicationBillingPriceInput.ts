import { isDefined } from 'twenty-shared/utils';

import { type ApplicationRegistrationPriceFormValues } from '@/settings/applications/types/ApplicationRegistrationPriceFormValues';
import { convertApplicationBillingPriceAmountToCents } from '@/settings/applications/utils/convertApplicationBillingPriceAmountToCents';
import { type CreateApplicationRegistrationBillingPriceInput } from '~/generated-metadata/graphql';

export const buildApplicationBillingPriceInput = ({
  label,
  amount,
  per,
  freeQuantity,
}: ApplicationRegistrationPriceFormValues): Pick<
  CreateApplicationRegistrationBillingPriceInput,
  'label' | 'amountCents' | 'per' | 'freeQuantity'
> => ({
  label: label.trim(),
  amountCents: convertApplicationBillingPriceAmountToCents(amount),
  // A price billed once per workspace has no unit to offer
  ...(isDefined(per) ? { per, freeQuantity: Number(freeQuantity) } : {}),
});
