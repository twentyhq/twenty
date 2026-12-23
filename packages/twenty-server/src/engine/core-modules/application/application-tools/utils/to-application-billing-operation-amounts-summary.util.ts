import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ApplicationToolSummary } from 'src/engine/core-modules/application/application-tools/types/application-tool-summary.type';
import { type ApplicationBillingOperationAmountDTO } from 'src/engine/core-modules/application/dtos/application-billing-operation-amount.dto';

// Left out when empty: an approval stored before operation amounts existed must still compare as unchanged
export const toApplicationBillingOperationAmountsSummary = (
  billingOperationAmounts: Pick<
    ApplicationBillingOperationAmountDTO,
    'label' | 'creditsPerUnitMicro'
  >[],
): Pick<ApplicationToolSummary, 'billingOperationAmounts'> =>
  isNonEmptyArray(billingOperationAmounts)
    ? {
        billingOperationAmounts: billingOperationAmounts.map(
          ({ label, creditsPerUnitMicro }) => ({ label, creditsPerUnitMicro }),
        ),
      }
    : {};
