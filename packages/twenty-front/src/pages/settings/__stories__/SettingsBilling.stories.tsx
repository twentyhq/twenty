import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { expect, userEvent, within } from 'storybook/test';

import { SettingsPath } from 'twenty-shared/types';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

import { getSettingsPath } from 'twenty-shared/utils';

import { SettingsBilling } from '~/pages/settings/billing/SettingsBilling';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/SettingsBilling',
  component: SettingsBilling,
  decorators: [WorkspaceDecorator, PageDecorator],
  args: { routePath: getSettingsPath(SettingsPath.Billing) },
  parameters: {
    msw: graphqlMocks,
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsBilling>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'View billing details' }),
    ).toBeVisible();
  },
};

export const BillingEmail: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', {
        name: mockCurrentWorkspace.billingCustomer.stripeCustomerEmail,
      }),
    ).toBeVisible();
  },
};

export const SeatCreditsTooltip: Story = {
  beforeEach: async () => {
    await mockedApolloClient.clearStore();

    return async () => {
      await mockedApolloClient.clearStore();
    };
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query('GetResourceCreditUsage', () => {
          return HttpResponse.json({
            data: {
              getResourceCreditUsage: [
                {
                  __typename: 'BillingResourceCreditUsage',
                  productKey: 'RESOURCE_CREDIT',
                  workspaceCreditsUsed: 3,
                  workspaceCreditsGranted: 26,
                  workspaceCreditsGrantedForSeats: 6,
                  workspaceCreditsSeats: 3,
                  workspaceCreditsExtraGranted: 0,
                  workspaceCreditsTotalGranted: 26,
                  unitPriceCents: 1,
                },
              ],
            },
          });
        }),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const creditsHeading = await canvas.findByText('26 credits');

    expect(canvas.queryByText(/from seats, reset each/)).toBeNull();

    await userEvent.hover(creditsHeading);

    const body = within(document.body);

    await expect(
      await body.findByText('Where your credits come from'),
    ).toBeVisible();
    await expect(
      await body.findByText(/6 from seats, reset each/),
    ).toBeVisible();
  },
};
