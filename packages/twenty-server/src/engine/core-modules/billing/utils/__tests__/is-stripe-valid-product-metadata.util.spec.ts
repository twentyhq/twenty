/* @license Enterprise */

import type Stripe from 'stripe';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { isStripeValidProductMetadata } from 'src/engine/core-modules/billing/utils/is-stripe-valid-product-metadata.util';
describe('isStripeValidProductMetadata', () => {
  it('should return true if metadata is empty', () => {
    const metadata: Stripe.Metadata = {};

    expect(isStripeValidProductMetadata(metadata)).toBe(true);
  });
  it('should return true if metadata has the correct keys with correct values', () => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.PRO,
      productKey: BillingProductKey.BASE_PRODUCT,
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(true);
  });

  it('should return true if metadata has extra keys', () => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.ENTERPRISE,
      priceUsageBased: 'LICENSED',
      productKey: BillingProductKey.RESOURCE_CREDIT,
      randomKey: 'randomValue',
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(true);
  });

  it.each(['ORGANIZATION_V3', 'ENTERPRISE_V2'])(
    'should return true for a base product of the %s plan',
    (planKey) => {
      const metadata: Stripe.Metadata = {
        planKey,
        productKey: BillingProductKey.BASE_PRODUCT,
      };

      expect(isStripeValidProductMetadata(metadata)).toBe(true);
    },
  );

  it('should return true for an application product without a plan key', () => {
    const metadata: Stripe.Metadata = {
      productKey: BillingProductKey.APPLICATION,
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(true);
  });

  it('should return true for a suspended seat product of a plan', () => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.PRO,
      productKey: BillingProductKey.BASE_PRODUCT,
      seatType: BillingSeatType.SUSPENDED,
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(true);
  });

  it('should return false for an unknown seat type', () => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.PRO,
      productKey: BillingProductKey.BASE_PRODUCT,
      seatType: 'invalid',
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });

  it('should return false for an application product with an unknown plan key', () => {
    const metadata: Stripe.Metadata = {
      planKey: 'invalid',
      productKey: BillingProductKey.APPLICATION,
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });

  it('should return false for a base product without a plan key', () => {
    const metadata: Stripe.Metadata = {
      productKey: BillingProductKey.BASE_PRODUCT,
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });

  it('should return false if metadata has invalid keys', () => {
    const metadata: Stripe.Metadata = {
      planKey: 'invalid',
      productKey: 'invalid',
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });

  it('should return false if metadata has invalid values', () => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.PRO,
      productKey: 'invalid',
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });

  it('should return true for a base product with valid application terms', () => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.PRO,
      productKey: BillingProductKey.BASE_PRODUCT,
      'app:5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683': JSON.stringify({
        prices: {
          'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21': {
            includedPerWorkspaceMember: 1,
          },
        },
      }),
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(true);
  });

  it.each([
    [
      'malformed application terms',
      'app:5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683',
      '{',
    ],
    [
      'an application key that is not a UUID',
      'app:linkedin',
      JSON.stringify({ prices: {} }),
    ],
  ])('should return false for a base product with %s', (_case, key, value) => {
    const metadata: Stripe.Metadata = {
      planKey: BillingPlanKey.PRO,
      productKey: BillingProductKey.BASE_PRODUCT,
      [key]: value,
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });

  it('should return false if the metadata does not have the required keys', () => {
    const metadata: Stripe.Metadata = {
      randomKey: 'randomValue',
    };

    expect(isStripeValidProductMetadata(metadata)).toBe(false);
  });
});
