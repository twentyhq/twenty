/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type PlanApplicationBilling } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { parsePlanApplicationBillingMetadataEntries } from 'src/engine/core-modules/billing/utils/parse-plan-application-billing-metadata-entries.util';

export const parsePlanApplicationBillingOrThrow = ({
  stripeProductId,
  metadata,
}: Pick<BillingProductEntity, 'stripeProductId'> & {
  metadata: Record<string, string | undefined>;
}): Map<string, PlanApplicationBilling> =>
  new Map(
    parsePlanApplicationBillingMetadataEntries(metadata).map(
      ({
        key,
        applicationUniversalIdentifier,
        planApplicationBilling,
        errorMessage,
      }) => {
        if (!isDefined(planApplicationBilling)) {
          throw new BillingException(
            `Product ${stripeProductId} has an invalid ${key} metadata${
              isDefined(errorMessage) ? `: ${errorMessage}` : ''
            }`,
            BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID,
          );
        }

        return [applicationUniversalIdentifier, planApplicationBilling];
      },
    ),
  );
