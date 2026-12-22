/* @license Enterprise */

import { MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS } from 'twenty-shared/application';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { z } from 'zod';

import { PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX } from 'src/engine/core-modules/billing/constants/plan-application-billing-metadata-key-prefix.constant';

const includedQuantitySchema = z.number().int().positive();

const planApplicationPriceSchema = z
  .strictObject({
    amountCents: z
      .number()
      .int()
      .positive()
      .max(MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS)
      .optional(),
    includedPerWorkspaceMember: includedQuantitySchema.optional(),
    includedPerWorkspace: includedQuantitySchema.optional(),
    isFullyIncluded: z.literal(true).optional(),
  })
  .refine(
    (planApplicationPrice) => Object.keys(planApplicationPrice).length > 0,
  )
  .refine(
    ({ amountCents, isFullyIncluded }) =>
      !isDefined(amountCents) || isFullyIncluded !== true,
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

export const parsePlanApplicationBillingMetadataEntries = (
  metadata: Record<string, string | undefined>,
) =>
  Object.entries(metadata)
    .filter(([key]) =>
      key.startsWith(PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX),
    )
    .map(([key, value]) => {
      const applicationUniversalIdentifier = key.slice(
        PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX.length,
      );

      const parsed = planApplicationBillingSchema.safeParse(value);

      return {
        key,
        applicationUniversalIdentifier,
        planApplicationBilling:
          isValidUuid(applicationUniversalIdentifier) && parsed.success
            ? parsed.data
            : null,
        errorMessage: parsed.success ? undefined : parsed.error.message,
      };
    });
