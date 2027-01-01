import { INTERNAL_CREDITS_PER_DISPLAY_CREDIT } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/types/ApplicationRegistrationOperationAmountFormValues';
import { type ApplicationBillingOperationAmount } from '~/generated-metadata/graphql';

export const buildApplicationRegistrationOperationAmountFormValues = (
  billingOperationAmounts: Pick<
    ApplicationBillingOperationAmount,
    'operation' | 'label' | 'creditsPerUnitMicro' | 'status'
  >[],
): ApplicationRegistrationOperationAmountFormValues[] =>
  billingOperationAmounts.map(
    ({ operation, label, creditsPerUnitMicro, status }) => ({
      operation,
      label,
      credits: isDefined(creditsPerUnitMicro)
        ? String(creditsPerUnitMicro / INTERNAL_CREDITS_PER_DISPLAY_CREDIT)
        : '',
      status,
    }),
  );
