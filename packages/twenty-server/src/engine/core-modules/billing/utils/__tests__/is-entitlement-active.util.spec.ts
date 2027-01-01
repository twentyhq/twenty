import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { isEntitlementActive } from 'src/engine/core-modules/billing/utils/is-entitlement-active.util';

describe('isEntitlementActive', () => {
  it('is false without a valid Organization license, whatever billing says', () => {
    expect(
      isEntitlementActive({
        key: BillingEntitlementKey.RLS,
        hasValidEnterprisePlan: false,
        isBillingEnabled: false,
        stripeEntitlementValue: true,
      }),
    ).toBe(false);
  });

  it.each([
    BillingEntitlementKey.CUSTOM_ROLES,
    BillingEntitlementKey.CUSTOM_INDEXES,
  ])(
    'is true without a license for %s, granted without billing (self-host)',
    (key) => {
      expect(
        isEntitlementActive({
          key,
          hasValidEnterprisePlan: false,
          isBillingEnabled: false,
          stripeEntitlementValue: false,
        }),
      ).toBe(true);
    },
  );

  it.each([
    BillingEntitlementKey.CUSTOM_ROLES,
    BillingEntitlementKey.CUSTOM_INDEXES,
  ])(
    'follows the Stripe entitlement value for %s, granted without billing, when billing is enabled (cloud)',
    (key) => {
      expect(
        isEntitlementActive({
          key,
          hasValidEnterprisePlan: true,
          isBillingEnabled: true,
          stripeEntitlementValue: false,
        }),
      ).toBe(false);

      expect(
        isEntitlementActive({
          key,
          hasValidEnterprisePlan: true,
          isBillingEnabled: true,
          stripeEntitlementValue: true,
        }),
      ).toBe(true);
    },
  );

  it('is true on a licensed instance with billing disabled (self-host)', () => {
    expect(
      isEntitlementActive({
        key: BillingEntitlementKey.RLS,
        hasValidEnterprisePlan: true,
        isBillingEnabled: false,
        stripeEntitlementValue: false,
      }),
    ).toBe(true);
  });

  it('follows the Stripe entitlement value when licensed and billing is enabled (cloud)', () => {
    expect(
      isEntitlementActive({
        key: BillingEntitlementKey.RLS,
        hasValidEnterprisePlan: true,
        isBillingEnabled: true,
        stripeEntitlementValue: true,
      }),
    ).toBe(true);

    expect(
      isEntitlementActive({
        key: BillingEntitlementKey.RLS,
        hasValidEnterprisePlan: true,
        isBillingEnabled: true,
        stripeEntitlementValue: false,
      }),
    ).toBe(false);
  });
});
