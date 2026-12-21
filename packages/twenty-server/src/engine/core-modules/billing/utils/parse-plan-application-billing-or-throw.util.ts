/* @license Enterprise */

import { isValidUuid } from 'twenty-shared/utils';
import { z } from 'zod';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX } from 'src/engine/core-modules/billing/constants/plan-application-billing-metadata-key-prefix.constant';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type PlanApplicationBilling } from 'src/engine/core-modules/billing/types/plan-application-billing.type';

const includedQuantitySchema = z.number().int().positive();

const planApplicationPriceSchema = z
  .strictObject({
    includedPerWorkspaceMember: includedQuantitySchema.optional(),
    includedPerWorkspace: includedQuantitySchema.optional(),
    isFullyIncluded: z.literal(true).optional(),
  })
  .refine(
    (planApplicationPrice) => Object.keys(planApplicationPrice).length > 0,
  );

// Strict on purpose: an unknown or misspelled field must fail, not bill an included price.
const planApplicationBillingSchema = z
  .string()
  .transform((value, context) => {
    try {
      return JSON.parse(value);
    } catch {
      context.issues.push({
        code: 'custom',
        message: 'Invalid JSON',
        input: value,
      });

      return z.NEVER;
    }
  })
  .pipe(
    z.strictObject({
      prices: z.record(
        z.string().refine(isValidUuid),
        planApplicationPriceSchema,
      ),
    }),
  );

export const parsePlanApplicationBillingOrThrow = ({
  stripeProductId,
  metadata,
}: Pick<BillingProductEntity, 'stripeProductId' | 'metadata'>): Map<
  string,
  PlanApplicationBilling
> =>
  new Map(
    Object.entries(metadata)
      .filter(([key]) =>
        key.startsWith(PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX),
      )
      .map(([key, value]) => {
        const applicationUniversalIdentifier = key.slice(
          PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX.length,
        );

        const parsed = planApplicationBillingSchema.safeParse(value);

        if (!isValidUuid(applicationUniversalIdentifier) || !parsed.success) {
          throw new BillingException(
            `Product ${stripeProductId} has an invalid ${key} metadata${
              parsed.success ? '' : `: ${parsed.error.message}`
            }`,
            BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID,
          );
        }

        return [applicationUniversalIdentifier, parsed.data];
      }),
  );
