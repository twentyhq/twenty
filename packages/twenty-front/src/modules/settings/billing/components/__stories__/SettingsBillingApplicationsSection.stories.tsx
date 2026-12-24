import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { CatalogDecorator, ComponentDecorator } from 'twenty-ui/testing';

import { SettingsBillingApplicationsSection } from '@/settings/billing/components/SettingsBillingApplicationsSection';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

const APPLICATION_ROWS = [
  {
    id: 'linkedin',
    billedQuantity: 4,
    freeQuantity: 0,
    includedInPlanQuantity: 0,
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
    billedQuantity: 4,
    freeQuantity: 0,
    includedInPlanQuantity: 0,
    unitAmount: 200,
    applicationPricePer: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
    applicationName: 'Slack',
    applicationLogoUrl: null,
  },
];

const YEARLY_APPLICATION_ROWS = APPLICATION_ROWS.map((applicationRow) => ({
  ...applicationRow,
  unitAmount: applicationRow.unitAmount * 12,
}));

const INCLUDED_APPLICATION_ROWS = [
  {
    id: 'whatsapp',
    billedQuantity: 2,
    freeQuantity: 0,
    includedInPlanQuantity: 3,
    unitAmount: 1000,
    applicationPricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    applicationName: 'WhatsApp',
    applicationLogoUrl: null,
  },
  {
    id: 'linkedin',
    billedQuantity: 0,
    freeQuantity: 0,
    includedInPlanQuantity: 1,
    unitAmount: 0,
    applicationPricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    applicationName: 'LinkedIn',
  },
  {
    id: 'telegram',
    billedQuantity: 3,
    freeQuantity: 1,
    includedInPlanQuantity: 2,
    unitAmount: 500,
    applicationPricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    applicationName: 'Telegram',
  },
  {
    id: 'call-recorder',
    billedQuantity: 0,
    freeQuantity: 0,
    includedInPlanQuantity: 1,
    unitAmount: 0,
    applicationPricePer: null,
    applicationName: 'Call recorder',
  },
  {
    id: 'messenger',
    billedQuantity: 0,
    freeQuantity: 0,
    includedInPlanQuantity: 0,
    unitAmount: 0,
    applicationPricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    applicationName: 'Messenger',
  },
];

const meta: Meta<typeof SettingsBillingApplicationsSection> = {
  title: 'Modules/Settings/Billing/SettingsBillingApplicationsSection',
  component: SettingsBillingApplicationsSection,
  decorators: [ComponentDecorator],
  args: {
    applicationRows: APPLICATION_ROWS,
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
    expect(await canvas.findByText('4 accounts × $7 ·')).toBeVisible();
    expect(await canvas.findByText('$28')).toBeVisible();
  },
};

export const ConnectedAccountOwnersTooltip: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.hover(await canvas.findByText('4 accounts × $7 ·'));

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

export const Yearly: Story = {
  args: {
    applicationRows: YEARLY_APPLICATION_ROWS,
    isYearlyPlan: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('4 members × $2 ·')).toBeVisible();
    expect(await canvas.findByText('$8')).toBeVisible();
  },
};

export const IncludedInPlan: Story = {
  args: { applicationRows: INCLUDED_APPLICATION_ROWS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('5 paid apps')).toBeVisible();
    expect(
      await canvas.findByText(
        '5 accounts, 3 included in your plan · 2 × $10 ·',
      ),
    ).toBeVisible();
    expect(await canvas.findByText('$20')).toBeVisible();
    expect(
      await canvas.findByText('1 account, included in your plan ·'),
    ).toBeVisible();
    expect(
      await canvas.findByText(
        '6 accounts, 1 free, 2 included in your plan · 3 × $5 ·',
      ),
    ).toBeVisible();
    expect(await canvas.findByText('Included in your plan ·')).toBeVisible();
    expect(
      await canvas.findByText('0 accounts, included in your plan ·'),
    ).toBeVisible();
    expect(await canvas.findAllByText('$0')).toHaveLength(3);
  },
};

const CATALOG_PROPS_BY_ITEMS: Record<string, Story['args']> = {
  none: { applicationRows: [] },
  'included in plan': { applicationRows: INCLUDED_APPLICATION_ROWS },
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
                  applicationRows: YEARLY_APPLICATION_ROWS,
                  isYearlyPlan: true,
                }
              : {},
        },
        {
          name: 'items',
          values: ['paid apps', 'included in plan', 'none'],
          props: (items: string) => CATALOG_PROPS_BY_ITEMS[items] ?? {},
        },
      ],
    },
  },
};
