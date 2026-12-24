/* @license Enterprise */

import { isString } from '@sniptt/guards';

import { PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX } from 'src/engine/core-modules/billing/constants/plan-application-billing-metadata-key-prefix.constant';

export const pickPlanApplicationBillingMetadata = (
  metadata: Record<string, string | undefined>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(metadata).filter(
      (entry): entry is [string, string] =>
        entry[0].startsWith(PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX) &&
        isString(entry[1]),
    ),
  );
