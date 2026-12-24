import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';

import {
  ApplicationBillingPriceCurrency,
  ApplicationBillingPriceUnit,
} from '~/generated-metadata/graphql';
import { SettingsApplicationRegistrationPricingSection } from '~/pages/settings/applications/components/SettingsApplicationRegistrationPricingSection';

const meta: Meta<typeof SettingsApplicationRegistrationPricingSection> = {
  title:
    'Pages/Settings/Applications/SettingsApplicationRegistrationPricingSection',
  component: SettingsApplicationRegistrationPricingSection,
  decorators: [ComponentWithRouterDecorator],
  args: {
    applicationRegistrationId: '20202020-6a7b-4c3d-8e4f-000000000010',
    billingPrices: [
      {
        universalIdentifier: '20202020-6a7b-4c3d-8e4f-000000000021',
        label: 'Platform',
        amountCents: 4900,
        currency: ApplicationBillingPriceCurrency.USD,
        per: null,
      },
      {
        universalIdentifier: '20202020-6a7b-4c3d-8e4f-000000000022',
        label: 'Per member',
        amountCents: 750,
        currency: ApplicationBillingPriceCurrency.USD,
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
      },
    ],
  },
};

export default meta;
type Story = StoryObj<typeof SettingsApplicationRegistrationPricingSection>;

export const ListsPrices: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Platform')).toBeVisible();
    await expect(canvas.getByText('Workspace')).toBeVisible();
    await expect(canvas.getByText('$49.00')).toBeVisible();
    await expect(canvas.getByText('Per member')).toBeVisible();
    await expect(canvas.getByText('Member')).toBeVisible();
    await expect(canvas.getByText('$7.50')).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Add price' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: /Per member/ }),
    ).toHaveAttribute(
      'href',
      '/settings/developers/apps/20202020-6a7b-4c3d-8e4f-000000000010/prices/20202020-6a7b-4c3d-8e4f-000000000022',
    );
  },
};

const LONG_LABEL =
  'Per member of the workspace, including guests, service accounts and every seat added during the billing period';

export const TruncatesLongLabel: Story = {
  args: {
    billingPrices: [
      {
        universalIdentifier: '20202020-6a7b-4c3d-8e4f-000000000021',
        label: LONG_LABEL,
        amountCents: 4900,
        currency: ApplicationBillingPriceCurrency.USD,
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const label = await canvas.findByText(LONG_LABEL);

    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    await expect(canvas.getByText('$49.00')).toBeVisible();
  },
};

export const WithoutPrice: Story = {
  args: { billingPrices: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Add price' }),
    ).toBeVisible();
    await expect(canvas.queryByText('Billed per')).not.toBeInTheDocument();
  },
};
