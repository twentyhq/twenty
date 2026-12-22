import { t } from '@lingui/core/macro';
import { z } from 'zod';

import { isValidApplicationBillingOperationCredits } from '@/settings/applications/utils/isValidApplicationBillingOperationCredits';

export const getApplicationRegistrationOperationAmountsFormSchema = () =>
  z.object({
    operations: z.array(
      z.object({
        operation: z.string(),
        label: z.string(),
        credits: z
          .string()
          .trim()
          .refine(isValidApplicationBillingOperationCredits, {
            error: () => t`Invalid amount`,
          }),
      }),
    ),
  });
