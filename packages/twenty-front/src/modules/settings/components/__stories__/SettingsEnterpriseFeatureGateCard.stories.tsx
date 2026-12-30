import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { billingState } from '@/client-config/states/billingState';
import { SettingsEnterpriseFeatureGateCard } from '@/settings/components/SettingsEnterpriseFeatureGateCard';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingEntitlementKey,
  BillingPlanKey,
} from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { mockedClientConfig } from '~/testing/mock-data/config';

const StyledContainer = styled.div`
  width: 600px;
`;

const meta: Meta<typeof SettingsEnterpriseFeatureGateCard> = {
  title: 'Modules/Settings/SettingsEnterpriseFeatureGateCard',
  component: SettingsEnterpriseFeatureGateCard,
  decorators: [
    (Story) => (
      <StyledContainer>
        <Story />
      </StyledContainer>
    ),
    ComponentWithRouterDecorator,
  ],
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
type Story = StoryObj<typeof SettingsEnterpriseFeatureGateCard>;

export const OrganizationEntitlement: Story = {
  args: {
    entitlementKey: BillingEntitlementKey.VALIDATION_RULES,
    description: 'Upgrade to Organization to set validation rules.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getByText('Organization feature')).toBeVisible();
    expect(canvas.getByRole('button', { name: 'Activate' })).toBeVisible();
  },
};

export const EnterpriseEntitlement: Story = {
  args: {
    entitlementKey: BillingEntitlementKey.SSO,
    description: 'Upgrade to Enterprise to configure SSO.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getByText('Enterprise feature')).toBeVisible();
    expect(canvas.getByRole('button', { name: 'Activate' })).toBeVisible();
  },
};

export const EnterpriseNotOnSale: Story = {
  args: {
    entitlementKey: BillingEntitlementKey.SSO,
    description: 'Upgrade to Organization to configure SSO.',
  },
  beforeEach: () => {
    jotaiStore.set(billingState.atom, mockedClientConfig.billing);
  },
  play: async ({ canvasElement }) => {
    expect(
      within(canvasElement).getByText('Organization feature'),
    ).toBeVisible();
  },
};

export const BillingDisabled: Story = {
  args: {
    entitlementKey: BillingEntitlementKey.SSO,
    description: 'Upgrade to Organization to configure SSO.',
  },
  beforeEach: () => {
    jotaiStore.set(billingState.atom, {
      ...mockedClientConfig.billing,
      isBillingEnabled: false,
      sellablePlanKeys: [],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getByText('Organization feature')).toBeVisible();
    expect(
      canvas.queryByRole('button', { name: 'Activate' }),
    ).not.toBeInTheDocument();
  },
};
