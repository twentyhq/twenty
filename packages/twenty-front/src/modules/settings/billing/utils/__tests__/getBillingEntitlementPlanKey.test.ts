import { getBillingEntitlementPlanKey } from '@/settings/billing/utils/getBillingEntitlementPlanKey';
import {
  BillingEntitlementKey,
  BillingPlanKey,
} from '~/generated-metadata/graphql';

const TWO_PLAN_SELLABLE_PLAN_KEYS = [
  BillingPlanKey.PRO_V2,
  BillingPlanKey.ORGANIZATION_V2,
];

const THREE_PLAN_SELLABLE_PLAN_KEYS = [
  BillingPlanKey.PRO_V2,
  BillingPlanKey.ORGANIZATION_V3,
  BillingPlanKey.ENTERPRISE_V2,
];

const ENTERPRISE_ENTITLEMENT_KEYS = [
  BillingEntitlementKey.SSO,
  BillingEntitlementKey.AUDIT_LOGS,
  BillingEntitlementKey.CUSTOM_INDEXES,
];

const ORGANIZATION_ENTITLEMENT_KEYS = [
  BillingEntitlementKey.CUSTOM_ROLES,
  BillingEntitlementKey.RLS,
  BillingEntitlementKey.RECORD_SHARING,
  BillingEntitlementKey.VALIDATION_RULES,
  BillingEntitlementKey.USAGE_LIMIT,
  BillingEntitlementKey.CUSTOM_DOMAIN,
];

const ALL_ENTITLEMENT_KEYS = [
  ...ENTERPRISE_ENTITLEMENT_KEYS,
  ...ORGANIZATION_ENTITLEMENT_KEYS,
];

describe('getBillingEntitlementPlanKey', () => {
  describe('when the three plans are on sale', () => {
    it.each(ENTERPRISE_ENTITLEMENT_KEYS)(
      'returns Enterprise for %s',
      (entitlementKey) => {
        expect(
          getBillingEntitlementPlanKey({
            entitlementKey,
            sellablePlanKeys: THREE_PLAN_SELLABLE_PLAN_KEYS,
          }),
        ).toBe(BillingPlanKey.ENTERPRISE_V2);
      },
    );

    it.each(ORGANIZATION_ENTITLEMENT_KEYS)(
      'returns Organization for %s',
      (entitlementKey) => {
        expect(
          getBillingEntitlementPlanKey({
            entitlementKey,
            sellablePlanKeys: THREE_PLAN_SELLABLE_PLAN_KEYS,
          }),
        ).toBe(BillingPlanKey.ORGANIZATION_V3);
      },
    );

    it('returns Organization without an entitlement key', () => {
      expect(
        getBillingEntitlementPlanKey({
          sellablePlanKeys: THREE_PLAN_SELLABLE_PLAN_KEYS,
        }),
      ).toBe(BillingPlanKey.ORGANIZATION_V3);
    });
  });

  it.each(ENTERPRISE_ENTITLEMENT_KEYS)(
    'returns Enterprise for %s when the new Organization plan is sold without Enterprise',
    (entitlementKey) => {
      expect(
        getBillingEntitlementPlanKey({
          entitlementKey,
          sellablePlanKeys: [
            BillingPlanKey.PRO_V2,
            BillingPlanKey.ORGANIZATION_V3,
          ],
        }),
      ).toBe(BillingPlanKey.ENTERPRISE_V2);
    },
  );

  it.each(ALL_ENTITLEMENT_KEYS)(
    'returns Organization for %s when the two plans are on sale',
    (entitlementKey) => {
      expect(
        getBillingEntitlementPlanKey({
          entitlementKey,
          sellablePlanKeys: TWO_PLAN_SELLABLE_PLAN_KEYS,
        }),
      ).toBe(BillingPlanKey.ORGANIZATION_V3);
    },
  );

  it.each(ALL_ENTITLEMENT_KEYS)(
    'returns Organization for %s when no plan is on sale',
    (entitlementKey) => {
      expect(
        getBillingEntitlementPlanKey({ entitlementKey, sellablePlanKeys: [] }),
      ).toBe(BillingPlanKey.ORGANIZATION_V3);
    },
  );
});
