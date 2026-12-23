import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type ComponentProps, useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { IconArrowUp, IconCheck, IconX } from 'twenty-ui/icon';
import { ComponentDecorator } from 'twenty-ui/testing';

import { SettingsBillingPlanComparisonTable } from '@/settings/billing/components/internal/SettingsBillingPlanComparisonTable';
import { SETTINGS_BILLING_PLAN_PRICE_FALLBACKS } from '@/settings/billing/constants/SettingsBillingPlanPriceFallbacks';
import {
  ApplicationBillingPriceCurrency,
  ApplicationBillingPriceUnit,
  BillingPlanKey,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';

const BillingComparison = (
  props: ComponentProps<typeof SettingsBillingPlanComparisonTable>,
) => {
  const [billingInterval, setBillingInterval] = useState(props.billingInterval);

  return (
    <SettingsBillingPlanComparisonTable
      {...props}
      billingInterval={billingInterval}
      onBillingIntervalChange={(interval) => {
        props.onBillingIntervalChange(interval);
        setBillingInterval(interval);
      }}
    />
  );
};

const meta = {
  title: 'Modules/Settings/Billing/SettingsBillingPlanComparisonTable',
  component: SettingsBillingPlanComparisonTable,
  decorators: [ComponentDecorator],
  parameters: { container: { width: 694 } },
  args: {
    billingInterval: SubscriptionInterval.Year,
    onBillingIntervalChange: fn(),
    comparedPlans: [
      {
        action: { title: 'Choose Pro', variant: 'solid' },
        planKey: BillingPlanKey.PRO,
      },
      {
        action: { title: 'Choose Organization', variant: 'outline' },
        planKey: BillingPlanKey.ENTERPRISE,
      },
    ],
    planPrices: SETTINGS_BILLING_PLAN_PRICE_FALLBACKS,
  },
  render: (args) => <BillingComparison {...args} />,
} satisfies Meta<typeof SettingsBillingPlanComparisonTable>;

export default meta;
type Story = StoryObj<typeof meta>;

const playBillingPeriodToggle: NonNullable<Story['play']> = async ({
  canvasElement,
  args,
}) => {
  const canvas = within(canvasElement);
  const period = within(
    canvas.getByRole('radiogroup', { name: 'Billing period' }),
  );

  await expect(period.getByRole('radio', { name: 'Annual' })).toBeChecked();
  await expect(canvas.getByText('Save 25% when billed annually')).toBeVisible();
  await userEvent.click(period.getByRole('radio', { name: 'Monthly' }));
  await expect(period.getByRole('radio', { name: 'Monthly' })).toBeChecked();
  await expect(args.onBillingIntervalChange).toHaveBeenLastCalledWith(
    SubscriptionInterval.Month,
  );
  await expect(canvas.getByText('Billed monthly')).toBeVisible();
  await userEvent.keyboard('{ArrowLeft}');
  await expect(period.getByRole('radio', { name: 'Annual' })).toBeChecked();
  await expect(args.onBillingIntervalChange).toHaveBeenLastCalledWith(
    SubscriptionInterval.Year,
  );
  await expect(canvas.getByText('Save 25% when billed annually')).toBeVisible();
};

export const BillingPeriod: Story = {
  play: playBillingPeriodToggle,
};

export const WithLegacyPlan: Story = {
  args: {
    comparedPlans: [
      {
        action: { disabled: true, title: 'Current', variant: 'outline' },
        isLegacy: true,
        planKey: BillingPlanKey.ENTERPRISE,
      },
      {
        action: {
          color: 'accent',
          Icon: IconArrowUp,
          title: 'Upgrade',
          variant: 'solid',
        },
        planKey: BillingPlanKey.PRO_V2,
      },
      {
        action: {
          color: 'accent',
          Icon: IconArrowUp,
          title: 'Upgrade',
          variant: 'solid',
        },
        planKey: BillingPlanKey.ORGANIZATION_V2,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByText('Early')[0]).toBeVisible();
    await expect(
      canvas.getAllByRole('button', { name: 'Upgrade' }),
    ).toHaveLength(2);
    await expect(canvas.getByText('Plan essentials')).toBeVisible();
    await expect(canvas.getByText('5 credits/month')).toBeVisible();
    await expect(canvas.getByText('≈ 100 AI tasks/week')).toBeVisible();
  },
};

const expectActionToFitInColumn = async (button: HTMLElement) => {
  const column = button.parentElement?.parentElement;

  await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(
    column?.getBoundingClientRect().right ?? 0,
  );
};

export const ThreePlansOnSale: Story = {
  parameters: { container: { width: 800 } },
  args: {
    comparedPlans: [
      {
        action: {
          Icon: IconX,
          title: 'Cancel the scheduled switch',
          variant: 'outline',
        },
        planKey: BillingPlanKey.PRO_V2,
      },
      {
        action: {
          disabled: true,
          Icon: IconCheck,
          title: 'Current',
          variant: 'outline',
        },
        planKey: BillingPlanKey.ORGANIZATION_V3,
      },
      {
        action: {
          color: 'accent',
          Icon: IconArrowUp,
          title: 'Upgrade',
          variant: 'solid',
        },
        planKey: BillingPlanKey.ENTERPRISE_V2,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const title of ['Cancel the scheduled switch', 'Current', 'Upgrade']) {
      await expectActionToFitInColumn(
        canvas.getByRole('button', { name: title }),
      );
    }
    await expect(canvas.queryByText('Early')).not.toBeInTheDocument();
  },
};

export const ThreePlansOnSaleWithIncludedApplication: Story = {
  parameters: { container: { width: 800 } },
  args: {
    ...ThreePlansOnSale.args,
    planApplicationPrices: [
      {
        __typename: 'BillingPlanApplicationPrice' as const,
        applicationName: 'LinkedIn',
        applicationUniversalIdentifier: 'linkedin',
        planInclusions: [
          {
            __typename: 'BillingPlanApplicationInclusion' as const,
            includedPerWorkspace: 0,
            includedPerWorkspaceMember: 1,
            isFullyIncluded: false,
            planKey: BillingPlanKey.ORGANIZATION_V3,
          },
          {
            __typename: 'BillingPlanApplicationInclusion' as const,
            includedPerWorkspace: 0,
            includedPerWorkspaceMember: 0,
            isFullyIncluded: true,
            planKey: BillingPlanKey.ENTERPRISE_V2,
          },
        ],
        price: {
          __typename: 'ApplicationBillingPrice' as const,
          amountCents: 700,
          currency: ApplicationBillingPriceCurrency.USD,
          freeQuantity: null,
          label: 'Connected account',
          per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
          universalIdentifier: 'connected-account',
        },
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('Apps')).toBeVisible();
    await expect(canvas.getByText('LinkedIn')).toBeVisible();
    await expect(
      canvas.queryByText('LinkedIn messaging'),
    ).not.toBeInTheDocument();
    await expect(canvas.getByText('$7/account/month')).toBeVisible();
    await expect(canvas.getByText('1 free account/user')).toBeVisible();
    await expect(canvas.getByText('then $7/account/month')).toBeVisible();
  },
};

const buildFourColumnPlans = (
  switchTitle: string,
): ComponentProps<
  typeof SettingsBillingPlanComparisonTable
>['comparedPlans'] => [
  {
    action: {
      disabled: true,
      Icon: IconCheck,
      title: 'Current',
      variant: 'outline',
    },
    isLegacy: true,
    planKey: BillingPlanKey.ENTERPRISE,
  },
  {
    action: { Icon: IconX, title: switchTitle, variant: 'outline' },
    planKey: BillingPlanKey.PRO_V2,
  },
  {
    action: {
      color: 'accent',
      Icon: IconArrowUp,
      title: 'Upgrade',
      variant: 'solid',
    },
    planKey: BillingPlanKey.ORGANIZATION_V3,
  },
  {
    action: { title: 'Update payment', variant: 'outline' },
    planKey: BillingPlanKey.ENTERPRISE_V2,
  },
];

export const ThreePlansOnSaleWithLegacyPlan: Story = {
  parameters: { container: { width: 800 } },
  args: {
    comparedPlans: buildFourColumnPlans('Cancel switch'),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const earlyPlanName = canvas.getAllByText('Organization')[0];

    await expect(earlyPlanName.scrollWidth).toBeLessThanOrEqual(
      earlyPlanName.clientWidth,
    );
    await expect(canvas.getAllByText('Early')[0]).toBeVisible();

    for (const title of ['Current', 'Cancel switch', 'Upgrade']) {
      const button = canvas.getByRole('button', { name: title });
      const label = within(button).getByText(title);

      await expectActionToFitInColumn(button);
      await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    }

    await expectActionToFitInColumn(
      canvas.getByRole('button', { name: 'Update payment' }),
    );
  },
};

export const ThreePlansOnSaleWithLongActionLabel: Story = {
  parameters: { container: { width: 800 } },
  args: {
    comparedPlans: buildFourColumnPlans('Cancel the scheduled switch'),
  },
  play: async ({ canvasElement }) => {
    await expectActionToFitInColumn(
      within(canvasElement).getByRole('button', {
        name: 'Cancel the scheduled switch',
      }),
    );
  },
};

export const MobileBillingPeriod: Story = {
  play: async (context) => {
    const canvas = within(context.canvasElement);
    const periodGroup = canvas.getByRole('radiogroup', {
      name: 'Billing period',
    });
    const headerCell = periodGroup.parentElement;
    const monthlyOption = within(periodGroup).getByRole('radio', {
      name: 'Monthly',
    });

    await expect(headerCell).not.toBeNull();
    await expect(
      monthlyOption.getBoundingClientRect().right,
    ).toBeLessThanOrEqual(headerCell?.getBoundingClientRect().right ?? 0);

    await playBillingPeriodToggle(context);
  },
  globals: { viewport: { value: 'mobile1' } },
};

export const MobileThreePlansOnSale: Story = {
  parameters: { container: { width: 320 } },
  args: ThreePlansOnSale.args,
  play: async ({ canvasElement }) => {
    const upgradeButton = within(canvasElement).getByRole('button', {
      name: 'Upgrade',
    });

    await expect(upgradeButton.querySelector('svg')).toBeVisible();
  },
  globals: { viewport: { value: 'mobile1' } },
};
