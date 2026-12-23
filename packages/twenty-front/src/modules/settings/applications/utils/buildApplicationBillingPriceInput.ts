import { isDefined } from 'twenty-shared/utils';

import { type ApplicationRegistrationPriceFormValues } from '@/settings/applications/types/ApplicationRegistrationPriceFormValues';
import { convertApplicationBillingPriceAmountToCents } from '@/settings/applications/utils/convertApplicationBillingPriceAmountToCents';
import { type CreateApplicationRegistrationBillingPriceInput } from '~/generated-metadata/graphql';

export const buildApplicationBillingPriceInput = ({
  label,
  amount,
  per,
}: ApplicationRegistrationPriceFormValues): Pick<
  CreateApplicationRegistrationBillingPriceInput,
  'label' | 'amountCents' | 'per'
> => ({
  label: label.trim(),
  amountCents: convertApplicationBillingPriceAmountToCents(amount),
  ...(isDefined(per) ? { per } : {}),
});
