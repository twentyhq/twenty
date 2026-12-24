/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { SUBSCRIBED_PLAN_METADATA_KEY } from 'src/engine/core-modules/billing/constants/subscribed-plan-metadata-key.constant';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { pickPlanApplicationBillingMetadata } from 'src/engine/core-modules/billing/utils/pick-plan-application-billing-metadata.util';

export const buildSubscribedPlanStripeMetadata = ({
  metadata,
}: Pick<BillingProductEntity, 'metadata'>): Record<string, string> =>
  isDefined(metadata.planKey)
    ? {
        ...pickPlanApplicationBillingMetadata(metadata),
        [SUBSCRIBED_PLAN_METADATA_KEY]: metadata.planKey,
      }
    : {};
