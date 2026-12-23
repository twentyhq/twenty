import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { billingState } from '@/client-config/states/billingState';
import { OrganizationAdornment } from '@/settings/enterprise/components/OrganizationAdornment';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingEntitlementKey,
  BillingPlanKey,
} from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { mockedClientConfig } from '~/testing/mock-data/config';

const meta: Meta<typeof OrganizationAdornment> = {
  title: 'Modules/Settings/Enterprise/OrganizationAdornment',
  component: OrganizationAdornment,
  decorators: [ComponentWithRouterDecorator],
  beforeEach: () => {
    jotaiStore.set(billingState.atom, {
      ...mockedClientConfig.billing,
      sellablePlanKeys: [
        BillingPlanKey.PRO_V2,
        BillingPlanKey.ORGANIZATION_V3,
        BillingPlanKey.ENTERPRISE_V2,
      ],
    });
  },
};

export default meta;
type Story = StoryObj<typeof OrganizationAdornment>;

export const OrganizationEntitlement: Story = {
  args: { entitlementKey: BillingEntitlementKey.CUSTOM_ROLES },
  play: async ({ canvasElement }) => {
    expect(
      within(canvasElement).getByRole('link', { name: 'Organization' }),
    ).toHaveAttribute('href', '/settings/billing/plans');
  },
};

export const EnterpriseEntitlement: Story = {
  args: { entitlementKey: BillingEntitlementKey.SSO },
  play: async ({ canvasElement }) => {
    expect(
      within(canvasElement).getByRole('link', { name: 'Enterprise' }),
    ).toHaveAttribute('href', '/settings/billing/plans');
  },
};

export const EnterpriseEntitlementIconOnly: Story = {
  args: { entitlementKey: BillingEntitlementKey.AUDIT_LOGS, iconOnly: true },
  play: async ({ canvasElement }) => {
    expect(
      within(canvasElement).getByRole('link', { name: 'Enterprise' }),
    ).toHaveAttribute('href', '/settings/billing/plans');
  },
};

export const EnterpriseNotOnSale: Story = {
  args: { entitlementKey: BillingEntitlementKey.SSO },
  beforeEach: () => {
    jotaiStore.set(billingState.atom, mockedClientConfig.billing);
  },
  play: async ({ canvasElement }) => {
    expect(
      within(canvasElement).getByRole('link', { name: 'Organization' }),
    ).toHaveAttribute('href', '/settings/billing/plans');
  },
};

export const BillingDisabled: Story = {
  args: { entitlementKey: BillingEntitlementKey.SSO },
  beforeEach: () => {
    jotaiStore.set(billingState.atom, {
      ...mockedClientConfig.billing,
      isBillingEnabled: false,
      sellablePlanKeys: [],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getByText('Organization')).toBeVisible();
    expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};
