import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { CatalogDecorator, ComponentDecorator } from 'twenty-ui/testing';

import { SettingsBillingApplicationsSection } from '@/settings/billing/components/SettingsBillingApplicationsSection';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

const APPLICATION_SUBSCRIPTION_ITEMS = [
  {
    id: 'linkedin',
    quantity: 4,
    unitAmount: 700,
    applicationPricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    applicationName: 'LinkedIn',
    applicationLogoUrl: null,
    connectedAccountOwners: [
      {
        userWorkspaceId: 'jane-doe',
        name: 'Jane Doe',
        connectedAccountCount: 2,
      },
      {
        userWorkspaceId: 'john-smith',
        name: 'John Smith',
        connectedAccountCount: 1,
      },
      {
        userWorkspaceId: 'long-email',
        name: 'maximilian.alexander.featherstonehaugh-montgomery@very-long-company-domain.example.com',
        connectedAccountCount: 1,
      },
    ],
  },
  {
    id: 'slack',
    quantity: 4,
    unitAmount: 200,
    applicationPricePer: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
    applicationName: 'Slack',
    applicationLogoUrl: null,
  },
];

const YEARLY_APPLICATION_SUBSCRIPTION_ITEMS =
  APPLICATION_SUBSCRIPTION_ITEMS.map((applicationSubscriptionItem) => ({
    ...applicationSubscriptionItem,
    unitAmount: applicationSubscriptionItem.unitAmount * 12,
  }));

const meta: Meta<typeof SettingsBillingApplicationsSection> = {
  title: 'Modules/Settings/Billing/SettingsBillingApplicationsSection',
  component: SettingsBillingApplicationsSection,
  decorators: [ComponentDecorator],
  args: {
    applicationSubscriptionItems: APPLICATION_SUBSCRIPTION_ITEMS,
    applicationsCount: 2,
    isYearlyPlan: false,
  },
};

export default meta;

type Story = StoryObj<typeof SettingsBillingApplicationsSection>;

export const Monthly: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('2 paid apps')).toBeVisible();
    expect(await canvas.findByText('LinkedIn')).toBeVisible();
    expect(await canvas.findByText('4 accounts × $7.00 ·')).toBeVisible();
    expect(await canvas.findByText('$28.00')).toBeVisible();
  },
};

export const ConnectedAccountOwnersTooltip: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.hover(await canvas.findByText('4 accounts × $7.00 ·'));

    const body = within(canvasElement.ownerDocument.body);

    expect(await body.findByText('Jane Doe')).toBeVisible();
    expect(await body.findByText('2 accounts')).toBeVisible();
    expect(await body.findByText('John Smith')).toBeVisible();
    expect(await body.findAllByText('1 account')).toHaveLength(2);

    const longOwnerName = await body.findByText(
      'maximilian.alexander.featherstonehaugh-montgomery@very-long-company-domain.example.com',
    );
    const tooltipPopup = longOwnerName.closest('[role="tooltip"], [data-side]');

    expect(longOwnerName.scrollWidth).toBeGreaterThan(
      longOwnerName.clientWidth,
    );
    expect(tooltipPopup).not.toBeNull();
    expect(longOwnerName.getBoundingClientRect().right).toBeLessThanOrEqual(
      tooltipPopup?.getBoundingClientRect().right ?? 0,
    );
  },
};

export const FreeUnits: Story = {
  args: {
    applicationSubscriptionItems: [
      { ...APPLICATION_SUBSCRIPTION_ITEMS[0], applicationPriceFreeQuantity: 3 },
      APPLICATION_SUBSCRIPTION_ITEMS[1],
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('First 3 free ·')).toBeVisible();
    expect(canvas.getAllByText(/free/)).toHaveLength(1);
    expect(await canvas.findByText('4 accounts × $7.00 ·')).toBeVisible();
  },
};

export const Yearly: Story = {
  args: {
    applicationSubscriptionItems: YEARLY_APPLICATION_SUBSCRIPTION_ITEMS,
    isYearlyPlan: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('4 members × $2.00 ·')).toBeVisible();
    expect(await canvas.findByText('$8.00')).toBeVisible();
  },
};

export const Catalog: Story = {
  decorators: [CatalogDecorator],
  parameters: {
    catalog: {
      dimensions: [
        {
          name: 'interval',
          values: ['monthly', 'yearly'],
          props: (interval: string) =>
            interval === 'yearly'
              ? {
                  applicationSubscriptionItems:
                    YEARLY_APPLICATION_SUBSCRIPTION_ITEMS,
                  isYearlyPlan: true,
                }
              : {},
        },
        {
          name: 'items',
          values: ['paid apps', 'none'],
          props: (items: string) =>
            items === 'none'
              ? { applicationSubscriptionItems: [], applicationsCount: 0 }
              : {},
        },
      ],
    },
  },
};
