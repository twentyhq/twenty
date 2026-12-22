import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useApplyBillingSubscriptionChange } from '@/settings/billing/hooks/useApplyBillingSubscriptionChange';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingPlanKey,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mockEnqueueToast = jest.fn();
const mockMutate = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useMutation: () => [mockMutate],
  useQuery: () => ({ data: undefined, loading: false, refetch: jest.fn() }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

jest.mock('@/settings/billing/hooks/usePlans', () => ({
  usePlans: () => ({
    isPlansLoaded: true,
    listPlans: () => [
      {
        planKey: 'ORGANIZATION_V2',
        upgradePlanKeys: [],
        downgradePlanKeys: ['ORGANIZATION_V3', 'PRO_V2'],
        baseProducts: [],
        resourceCreditProducts: [],
      },
    ],
  }),
}));

const { currentBillingSubscription } = mockCurrentWorkspace;
const [baseItem] = currentBillingSubscription.billingSubscriptionItems;

const organizationSubscription = {
  ...currentBillingSubscription,
  currentPeriodEnd: '2027-02-03T12:00:00.000Z',
  billingSubscriptionItems: [
    {
      ...baseItem,
      billingProduct: {
        ...baseItem.billingProduct,
        metadata: {
          ...baseItem.billingProduct.metadata,
          planKey: BillingPlanKey.ORGANIZATION_V2,
        },
      },
    },
  ],
};

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <I18nProvider i18n={i18n}>{children}</I18nProvider>
  </JotaiProvider>
);

const switchPlan = async ({
  status,
  targetPlanKey,
}: {
  status: SubscriptionStatus;
  targetPlanKey: BillingPlanKey;
}) => {
  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    currentBillingSubscription: { ...organizationSubscription, status },
  });

  mockMutate.mockResolvedValue({
    data: {
      switchBillingPlan: {
        currentBillingSubscription: organizationSubscription,
        billingSubscriptions: [],
      },
    },
  });

  const { result } = renderHook(() => useApplyBillingSubscriptionChange(), {
    wrapper: Wrapper,
  });

  await act(async () => {
    await result.current.applyBillingSubscriptionChange({
      type: 'SWITCH_PLAN',
      targetPlanKey,
    });
  });
};

describe('useApplyBillingSubscriptionChange', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    {
      scenario: 'a scheduled switch to a plan with the same name',
      status: SubscriptionStatus.Active,
      targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
      message:
        'Subscription will be switched to the new Organization plan on Feb 3, 2027.',
    },
    {
      scenario: 'an immediate switch to a plan with the same name',
      status: SubscriptionStatus.Trialing,
      targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
      message: 'Subscription has been moved to the new Organization plan.',
    },
    {
      scenario: 'a scheduled switch to a plan with another name',
      status: SubscriptionStatus.Active,
      targetPlanKey: BillingPlanKey.PRO_V2,
      message: 'Subscription will be switched to Pro Plan the Feb 3, 2027.',
    },
  ])('should confirm $scenario', async ({ status, targetPlanKey, message }) => {
    await switchPlan({ status, targetPlanKey });

    expect(mockEnqueueToast).toHaveBeenCalledWith({
      status: 'success',
      children: message,
    });
  });
});
