import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useBillingSubscriptionChangeWording } from '@/settings/billing/hooks/useBillingSubscriptionChangeWording';
import { type BillingSubscriptionChange } from '@/settings/billing/types/BillingSubscriptionChange';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingPlanKey,
  SubscriptionInterval,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const buildPlan = ({
  downgradePlanKeys = [],
  isSellable = false,
  planKey,
  upgradePlanKeys = [],
}: {
  downgradePlanKeys?: BillingPlanKey[];
  isSellable?: boolean;
  planKey: BillingPlanKey;
  upgradePlanKeys?: BillingPlanKey[];
}) => ({
  planKey,
  isSellable,
  upgradePlanKeys,
  downgradePlanKeys,
  baseProducts: [],
  resourceCreditProducts: [],
});

const TWO_PLANS_ON_SALE = [
  buildPlan({
    planKey: BillingPlanKey.PRO_V2,
    isSellable: true,
    upgradePlanKeys: [BillingPlanKey.ORGANIZATION_V2],
  }),
  buildPlan({
    planKey: BillingPlanKey.ORGANIZATION_V2,
    isSellable: true,
    downgradePlanKeys: [BillingPlanKey.PRO_V2],
  }),
  buildPlan({
    planKey: BillingPlanKey.PRO,
    upgradePlanKeys: [BillingPlanKey.PRO_V2, BillingPlanKey.ORGANIZATION_V2],
  }),
];

const THREE_PLANS_ON_SALE = [
  buildPlan({
    planKey: BillingPlanKey.PRO_V2,
    isSellable: true,
    upgradePlanKeys: [
      BillingPlanKey.ORGANIZATION_V3,
      BillingPlanKey.ENTERPRISE_V2,
    ],
  }),
  buildPlan({
    planKey: BillingPlanKey.ORGANIZATION_V3,
    isSellable: true,
    upgradePlanKeys: [BillingPlanKey.ENTERPRISE_V2],
    downgradePlanKeys: [BillingPlanKey.PRO_V2],
  }),
  buildPlan({
    planKey: BillingPlanKey.ENTERPRISE_V2,
    isSellable: true,
    downgradePlanKeys: [BillingPlanKey.ORGANIZATION_V3, BillingPlanKey.PRO_V2],
  }),
  buildPlan({
    planKey: BillingPlanKey.ORGANIZATION_V2,
    downgradePlanKeys: [BillingPlanKey.ORGANIZATION_V3, BillingPlanKey.PRO_V2],
  }),
  buildPlan({
    planKey: BillingPlanKey.PRO,
    upgradePlanKeys: [
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V3,
      BillingPlanKey.ENTERPRISE_V2,
    ],
  }),
];

const mockListPlans = jest.fn();
const mockUseNextPlan = jest.fn();

jest.mock('@/settings/billing/hooks/usePlans', () => ({
  usePlans: () => ({ isPlansLoaded: true, listPlans: mockListPlans }),
}));

jest.mock('@/settings/billing/hooks/useNextPlan', () => ({
  useNextPlan: () => mockUseNextPlan(),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <I18nProvider i18n={i18n}>{children}</I18nProvider>
  </JotaiProvider>
);

const getWording = ({
  change,
  currentPlanKey,
  status = SubscriptionStatus.Active,
}: {
  change: BillingSubscriptionChange;
  currentPlanKey: BillingPlanKey;
  status?: SubscriptionStatus;
}) => {
  const { currentBillingSubscription } = mockCurrentWorkspace;
  const [baseItem] = currentBillingSubscription.billingSubscriptionItems;

  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    currentBillingSubscription: {
      ...currentBillingSubscription,
      status,
      interval: SubscriptionInterval.Year,
      currentPeriodEnd: '2027-02-03T12:00:00.000Z',
      billingSubscriptionItems: [
        {
          ...baseItem,
          billingProduct: {
            ...baseItem.billingProduct,
            metadata: {
              ...baseItem.billingProduct.metadata,
              planKey: currentPlanKey,
            },
          },
        },
      ],
    },
  });

  const { result, unmount } = renderHook(
    () => useBillingSubscriptionChangeWording(),
    { wrapper: Wrapper },
  );
  const wording = result.current.getBillingSubscriptionChangeWording({
    change,
  });

  unmount();

  return wording;
};

describe('useBillingSubscriptionChangeWording', () => {
  beforeEach(() => {
    mockListPlans.mockReturnValue(THREE_PLANS_ON_SALE);
    mockUseNextPlan.mockReturnValue({ nextPlan: undefined });
  });

  it('should say what is lost on a downgrade to a plan with the same name', () => {
    expect(
      getWording({
        change: {
          type: 'SWITCH_PLAN',
          targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
        },
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      }),
    ).toEqual({
      title: 'Switch to the new Organization plan?',
      subtitle:
        'Your plan switches to the new Organization plan on Feb 3, 2027, at the end of your current billing period. From Feb 3, 2027, you will be charged $19 per user per month, billed annually. Not included in the new Organization plan: SSO, Index management, Audit logs, and Priority support. Log retention drops to 2 hours and older logs are deleted.',
    });
  });

  it('should say what is lost on the same downgrade during a trial', () => {
    expect(
      getWording({
        change: {
          type: 'SWITCH_PLAN',
          targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
        },
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
        status: SubscriptionStatus.Trialing,
      }),
    ).toEqual({
      title: 'Switch to the new Organization plan?',
      subtitle:
        'Your plan moves to the new Organization plan immediately and your trial continues. When your trial ends, you will be charged $19 per user per month, billed annually. Not included in the new Organization plan: SSO, Index management, Audit logs, and Priority support. Log retention drops to 2 hours and older logs are deleted.',
    });
  });

  it('should tell the two plans apart when canceling that downgrade', () => {
    mockUseNextPlan.mockReturnValue({
      nextPlan: { planKey: BillingPlanKey.ORGANIZATION_V3 },
    });

    expect(
      getWording({
        change: { type: 'CANCEL_PLAN_SWITCH' },
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      }).subtitle,
    ).toBe(
      'This cancels the scheduled switch to the new Organization plan on Feb 3, 2027. You stay on your current Organization plan. You are charged $39 per user per month, billed annually.',
    );
  });

  it('should tell the two plans apart when canceling an interval switch keeps that downgrade', () => {
    mockUseNextPlan.mockReturnValue({
      nextPlan: { planKey: BillingPlanKey.ORGANIZATION_V3 },
    });

    expect(
      getWording({
        change: { type: 'CANCEL_INTERVAL_SWITCH' },
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      }).subtitle,
    ).toContain(
      'Your scheduled switch to the new Organization plan on Feb 3, 2027 is kept.',
    );
  });

  it('should say what is lost on an upgrade to a plan with the same name', () => {
    mockListPlans.mockReturnValue(TWO_PLANS_ON_SALE);

    expect(
      getWording({
        change: { type: 'SWITCH_PLAN', targetPlanKey: BillingPlanKey.PRO_V2 },
        currentPlanKey: BillingPlanKey.PRO,
      }),
    ).toEqual({
      title: 'Move to the new Pro plan?',
      subtitle:
        'Your plan moves to the new Pro plan immediately, with a prorated charge for the rest of your current billing period. You will be charged $9 per user per month, billed annually. Not included in the new Pro plan: Read/Edit/Delete permissions and Field-level permissions.',
    });
  });

  it('should say what is lost on a downgrade to a plan with another name', () => {
    mockListPlans.mockReturnValue(TWO_PLANS_ON_SALE);

    expect(
      getWording({
        change: { type: 'SWITCH_PLAN', targetPlanKey: BillingPlanKey.PRO_V2 },
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      }),
    ).toEqual({
      title: 'Switch to Pro?',
      subtitle:
        'Your plan switches to Pro on Feb 3, 2027, at the end of your current billing period. From Feb 3, 2027, you will be charged $9 per user per month, billed annually. Not included in Pro: SSO, Read/Edit/Delete permissions, Field-level permissions, Record-level permissions, Encryption key rotation, Audit logs, Priority support, Implementation partners, Custom domain (crm.yourco.com), and Install shared tarball app. Log retention drops to 2 hours and older logs are deleted.',
    });
  });

  it('should say what is lost on an upgrade to a plan with another name', () => {
    expect(
      getWording({
        change: {
          type: 'SWITCH_PLAN',
          targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
        },
        currentPlanKey: BillingPlanKey.PRO,
      }),
    ).toEqual({
      title: 'Upgrade to Organization?',
      subtitle:
        'Your plan switches to Organization immediately, with a prorated charge for the rest of your current billing period. You will be charged $19 per user per month, billed annually. Not included in Organization: Index management.',
    });
  });

  it('should add no note when the switch loses nothing', () => {
    mockListPlans.mockReturnValue(TWO_PLANS_ON_SALE);

    expect(
      getWording({
        change: {
          type: 'SWITCH_PLAN',
          targetPlanKey: BillingPlanKey.ORGANIZATION_V2,
        },
        currentPlanKey: BillingPlanKey.PRO_V2,
      }),
    ).toEqual({
      title: 'Upgrade to Organization?',
      subtitle:
        'Your plan switches to Organization immediately, with a prorated charge for the rest of your current billing period. You will be charged $39 per user per month, billed annually.',
    });
  });
});
