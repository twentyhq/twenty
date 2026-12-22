import { isNonEmptyString } from '@sniptt/guards';

import { type ApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/types/ApplicationRegistrationOperationAmountFormValues';
import { convertApplicationBillingOperationCreditsToMicro } from '@/settings/applications/utils/convertApplicationBillingOperationCreditsToMicro';
import { type ApplicationBillingOperationAmountInput } from '~/generated-metadata/graphql';

export const buildApplicationBillingOperationAmountInputs = (
  operations: ApplicationRegistrationOperationAmountFormValues[],
): ApplicationBillingOperationAmountInput[] =>
  operations
    .filter(({ credits }) => isNonEmptyString(credits))
    .map(({ operation, credits }) => ({
      operation,
      creditsPerUnitMicro:
        convertApplicationBillingOperationCreditsToMicro(credits),
    }));
