/* @license Enterprise */

import { isNonEmptyString } from '@sniptt/guards';
import { isValidUuid } from 'twenty-shared/utils';
import { z } from 'zod';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';

const includedApplicationPricesPerSeatSchema = z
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
  .pipe(z.record(z.string().refine(isValidUuid), z.number().int().positive()));

export const parseIncludedApplicationPricesPerSeatOrThrow = ({
  stripeProductId,
  metadata,
}: Pick<BillingProductEntity, 'stripeProductId' | 'metadata'>): Map<
  string,
  number
> => {
  const { includedApplicationPricesPerSeat } = metadata;

  if (!isNonEmptyString(includedApplicationPricesPerSeat)) {
    return new Map();
  }

  const parsed = includedApplicationPricesPerSeatSchema.safeParse(
    includedApplicationPricesPerSeat,
  );

  if (!parsed.success) {
    throw new BillingException(
      `Product ${stripeProductId} has an invalid includedApplicationPricesPerSeat metadata: ${parsed.error.message}`,
      BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID,
    );
  }

  return new Map(Object.entries(parsed.data));
};
