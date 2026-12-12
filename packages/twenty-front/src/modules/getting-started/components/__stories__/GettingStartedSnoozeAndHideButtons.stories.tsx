import { MockedProvider } from '@apollo/client/testing/react';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { billingState } from '@/client-config/states/billingState';
import { GettingStartedSnoozeAndHideButtons } from '@/getting-started/components/GettingStartedSnoozeAndHideButtons';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  SubscriptionStatus,
  UserCreditsFallback,
} from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedClientConfig } from '~/testing/mock-data/config';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const buildTrialingWorkspace = (hasPaymentMethod: boolean) => ({
  ...mockCurrentWorkspace,
  currentBillingSubscription: {
    ...mockCurrentWorkspace.currentBillingSubscription,
    status: SubscriptionStatus.Trialing,
    currentPeriodEnd: '2024-03-15T12:00:00.000Z',
  },
  billingCustomer: {
    id: '20202020-1c25-4d02-bf25-6aeccf7ea419',
    hasPaymentMethod,
    userCreditsFallback: UserCreditsFallback.STOP,
  },
});

const StyledHeaderFrame = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: ${themeCssVariables.spacing[4]};
  width: 480px;
`;

const meta: Meta<typeof GettingStartedSnoozeAndHideButtons> = {
  title: 'Modules/GettingStarted/GettingStartedSnoozeAndHideButtons',
  component: GettingStartedSnoozeAndHideButtons,
  decorators: [
    (Story) => (
      <StyledHeaderFrame>
        <Story />
      </StyledHeaderFrame>
    ),
    ToastDecorator,
    ComponentWithRouterDecorator,
    (Story) => (
      <MockedProvider>
        <Story />
      </MockedProvider>
    ),
  ],
  beforeEach: () => {
    jotaiStore.set(billingState.atom, mockedClientConfig.billing);
  },
};

export default meta;

type Story = StoryObj<typeof GettingStartedSnoozeAndHideButtons>;

export const WithoutPaymentMethod: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, buildTrialingWorkspace(false));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Snooze' }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Hide for good' }),
    ).not.toBeInTheDocument();
  },
};

export const WithPaymentMethod: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, buildTrialingWorkspace(true));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Snooze' }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole('button', { name: 'Hide for good' }),
    ).toBeVisible();
  },
};
