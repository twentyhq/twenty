import { t } from '@lingui/core/macro';
import { z } from 'zod';

import { isValidApplicationBillingPriceAmount } from '@/settings/applications/utils/isValidApplicationBillingPriceAmount';
import { isValidApplicationBillingPriceFreeQuantity } from '@/settings/applications/utils/isValidApplicationBillingPriceFreeQuantity';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export const getApplicationRegistrationPriceFormSchema = () =>
  z.object({
    label: z
      .string()
      .trim()
      .min(1, { error: () => t`Label is required` }),
    amount: z.string().refine(isValidApplicationBillingPriceAmount, {
      error: () => t`Invalid amount`,
    }),
    per: z.enum(ApplicationBillingPriceUnit).nullable(),
    freeQuantity: z
      .string()
      .refine(isValidApplicationBillingPriceFreeQuantity, {
        error: () => t`Enter a whole number`,
      }),
  });
