import { isNonEmptyString } from '@sniptt/guards';
import { t } from '@lingui/core/macro';
import { MAX_APPLICATION_BILLING_OPERATION_NAME_LENGTH } from 'twenty-shared/application';
import { z } from 'zod';

import { isValidApplicationBillingOperationCredits } from '@/settings/applications/utils/isValidApplicationBillingOperationCredits';
import { ApplicationBillingOperationAmountStatus } from '~/generated-metadata/graphql';

export const getApplicationRegistrationOperationAmountsFormSchema = () =>
  z
    .object({
      operations: z.array(
        z.object({
          operation: z.string().trim(),
          label: z.string(),
          status: z.enum(ApplicationBillingOperationAmountStatus),
          credits: z
            .string()
            .trim()
            .refine(isValidApplicationBillingOperationCredits, {
              error: () => t`Invalid amount`,
            }),
        }),
      ),
    })
    .superRefine(({ operations }, context) => {
      operations.forEach(({ operation, status, credits }, index) => {
        if (status === ApplicationBillingOperationAmountStatus.DECLARED) {
          return;
        }

        if (
          !isNonEmptyString(operation) ||
          operation.length > MAX_APPLICATION_BILLING_OPERATION_NAME_LENGTH
        ) {
          context.addIssue({
            code: 'custom',
            path: ['operations', index, 'operation'],
            message: t`Invalid operation name`,
          });
        } else if (
          operations.findIndex((other) => other.operation === operation) !==
          index
        ) {
          context.addIssue({
            code: 'custom',
            path: ['operations', index, 'operation'],
            message: t`Operation already listed`,
          });
        }

        // An undeclared row without an amount would be dropped on save without a word
        if (!isNonEmptyString(credits)) {
          context.addIssue({
            code: 'custom',
            path: ['operations', index, 'credits'],
            message: t`Invalid amount`,
          });
        }
      });
    });
