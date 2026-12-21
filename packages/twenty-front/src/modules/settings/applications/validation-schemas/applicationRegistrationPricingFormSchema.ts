import { t } from '@lingui/core/macro';
import { z } from 'zod';

import { isValidApplicationBillingPriceAmount } from '@/settings/applications/utils/isValidApplicationBillingPriceAmount';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export const getApplicationRegistrationPricingFormSchema = () =>
  z.object({
    prices: z.array(
      z.object({
        universalIdentifier: z.string().nullable(),
        label: z
          .string()
          .trim()
          .min(1, { error: () => t`Label is required` }),
        amount: z.string().refine(isValidApplicationBillingPriceAmount, {
          error: () => t`Invalid amount`,
        }),
        per: z.enum(ApplicationBillingPriceUnit).nullable(),
      }),
    ),
  });
