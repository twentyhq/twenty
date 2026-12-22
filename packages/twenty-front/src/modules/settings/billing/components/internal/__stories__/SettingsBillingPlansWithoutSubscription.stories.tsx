import { type Meta, type StoryObj } from '@storybook/react-vite';
import { delay, graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { SettingsBillingPlansWithoutSubscription } from '@/settings/billing/components/internal/SettingsBillingPlansWithoutSubscription';
import {
  BillingPlanKey,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const onCheckoutSession = fn();

const PLAN_PRICE = {
  [SubscriptionInterval.Year]: 19,
  [SubscriptionInterval.Month]: 25,
};

const meta: Meta<typeof SettingsBillingPlansWithoutSubscription> = {
  title: 'Modules/Settings/Billing/SettingsBillingPlansWithoutSubscription',
  component: SettingsBillingPlansWithoutSubscription,
  decorators: [ToastDecorator, MemoryRouterDecorator, ComponentDecorator],
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('CheckoutSession', async ({ variables }) => {
          onCheckoutSession(variables);
          await delay('infinite');

          return HttpResponse.json({ data: null });
        }),
      ],
    },
  },
  args: {
    billingInterval: SubscriptionInterval.Year,
    comparedPlanKeys: [
      BillingPlanKey.ENTERPRISE,
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V2,
    ],
    onBillingIntervalChange: fn(),
    planPrices: {
      [BillingPlanKey.PRO]: PLAN_PRICE,
      [BillingPlanKey.ENTERPRISE]: PLAN_PRICE,
      [BillingPlanKey.PRO_V2]: PLAN_PRICE,
      [BillingPlanKey.ORGANIZATION_V2]: PLAN_PRICE,
    },
  },
  beforeEach: () => {
    onCheckoutSession.mockClear();
  },
};

export default meta;
type Story = StoryObj<typeof SettingsBillingPlansWithoutSubscription>;

export const ChooseThirdPlan: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const choosePlanButtons = await canvas.findAllByRole('button', {
      name: 'Choose plan',
    });

    await expect(choosePlanButtons).toHaveLength(3);
    await userEvent.click(choosePlanButtons[2]);

    await waitFor(
      () =>
        expect(onCheckoutSession).toHaveBeenLastCalledWith(
          expect.objectContaining({
            plan: BillingPlanKey.ORGANIZATION_V2,
            recurringInterval: SubscriptionInterval.Year,
            requirePaymentMethod: true,
          }),
        ),
      { timeout: 5000 },
    );
    await expect(onCheckoutSession).toHaveBeenCalledTimes(1);

    for (const button of choosePlanButtons) {
      await expect(button).toBeDisabled();
    }
    await expect(choosePlanButtons[0]).not.toHaveAttribute('aria-busy', 'true');
    await expect(choosePlanButtons[1]).not.toHaveAttribute('aria-busy', 'true');
    await expect(choosePlanButtons[2]).toHaveAttribute('aria-busy', 'true');
  },
};
