import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { billingState } from '@/client-config/states/billingState';
import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  type Billing,
  BillingEntitlementKey,
  BillingPlanKey,
} from '~/generated-metadata/graphql';
import { mockedClientConfig } from '~/testing/mock-data/config';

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

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
);

const renderPlanLabel = ({
  billing,
  entitlementKey,
}: {
  billing: Billing | null;
  entitlementKey?: BillingEntitlementKey;
}) => {
  jotaiStore.set(billingState.atom, billing);

  return renderHook(() => useBillingEntitlementPlanLabel(entitlementKey), {
    wrapper: Wrapper,
  }).result.current;
};

describe('useBillingEntitlementPlanLabel', () => {
  describe('when Enterprise is on sale', () => {
    const billing = {
      ...mockedClientConfig.billing,
      sellablePlanKeys: THREE_PLAN_SELLABLE_PLAN_KEYS,
    };

    it.each(ENTERPRISE_ENTITLEMENT_KEYS)(
      'returns Enterprise for %s',
      (entitlementKey) => {
        expect(renderPlanLabel({ billing, entitlementKey })).toBe('Enterprise');
      },
    );

    it.each(ORGANIZATION_ENTITLEMENT_KEYS)(
      'returns Organization for %s',
      (entitlementKey) => {
        expect(renderPlanLabel({ billing, entitlementKey })).toBe(
          'Organization',
        );
      },
    );

    it('returns Organization without an entitlement key', () => {
      expect(renderPlanLabel({ billing })).toBe('Organization');
    });
  });

  it.each(ALL_ENTITLEMENT_KEYS)(
    'returns Organization for %s when Enterprise is not on sale',
    (entitlementKey) => {
      expect(
        renderPlanLabel({
          billing: {
            ...mockedClientConfig.billing,
            sellablePlanKeys: TWO_PLAN_SELLABLE_PLAN_KEYS,
          },
          entitlementKey,
        }),
      ).toBe('Organization');
    },
  );

  it.each(ALL_ENTITLEMENT_KEYS)(
    'returns Organization for %s when billing is off',
    (entitlementKey) => {
      expect(
        renderPlanLabel({
          billing: {
            ...mockedClientConfig.billing,
            isBillingEnabled: false,
            sellablePlanKeys: THREE_PLAN_SELLABLE_PLAN_KEYS,
          },
          entitlementKey,
        }),
      ).toBe('Organization');
    },
  );

  it('returns Organization before the client config is loaded', () => {
    expect(
      renderPlanLabel({
        billing: null,
        entitlementKey: BillingEntitlementKey.SSO,
      }),
    ).toBe('Organization');
  });

  it('returns Organization when a cached client config has no sellable plan keys', () => {
    const { sellablePlanKeys: _sellablePlanKeys, ...billing } =
      mockedClientConfig.billing;

    expect(
      renderPlanLabel({
        billing: billing as Billing,
        entitlementKey: BillingEntitlementKey.SSO,
      }),
    ).toBe('Organization');
  });
});
