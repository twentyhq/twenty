import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { isGrantableBillingEntitlementKey } from 'src/engine/core-modules/billing/utils/is-grantable-billing-entitlement-key.util';

describe('isGrantableBillingEntitlementKey', () => {
  it.each(
    Object.values(BillingEntitlementKey).filter(
      (key) => key !== BillingEntitlementKey.USAGE_LIMIT,
    ),
  )('accepts %s', (key) => {
    expect(isGrantableBillingEntitlementKey(key)).toBe(true);
  });

  it('refuses USAGE_LIMIT, whose activation resets usage counters', () => {
    expect(
      isGrantableBillingEntitlementKey(BillingEntitlementKey.USAGE_LIMIT),
    ).toBe(false);
  });

  it('refuses an unknown key', () => {
    expect(isGrantableBillingEntitlementKey('CUSTOM_INDEX')).toBe(false);
  });
});
