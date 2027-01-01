import { isNonEmptyString } from '@sniptt/guards';
import { MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO } from 'twenty-shared/application';

import { convertApplicationBillingOperationCreditsToMicro } from '@/settings/applications/utils/convertApplicationBillingOperationCreditsToMicro';

const CREDITS_PATTERN = /^\d+(\.\d{1,6})?$/;

export const isValidApplicationBillingOperationCredits = (
  credits: string,
): boolean =>
  !isNonEmptyString(credits) ||
  (CREDITS_PATTERN.test(credits) &&
    convertApplicationBillingOperationCreditsToMicro(credits) <=
      MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO);
