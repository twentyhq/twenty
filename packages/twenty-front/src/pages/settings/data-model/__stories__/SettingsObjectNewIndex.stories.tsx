import { type Meta, type StoryObj } from '@storybook/react-vite';
import { http, HttpResponse } from 'msw';
import { expect, within } from 'storybook/test';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';
import { SettingsObjectNewIndex } from '~/pages/settings/data-model/new-index/SettingsObjectNewIndex';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedClientConfigWithThreePlansOnSale } from '~/testing/mock-data/config';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/DataModel/SettingsObjectNewIndex',
  component: SettingsObjectNewIndex,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/objects/:objectNamePlural/new-index',
    routeParams: { ':objectNamePlural': 'companies' },
  },
  parameters: {
    msw: graphqlMocks,
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsObjectNewIndex>;

export const WithCustomIndexesEntitlement: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      billingEntitlements: [
        { key: BillingEntitlementKey.CUSTOM_INDEXES, value: true },
      ],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Use indexes sparingly')).toBeVisible();
    expect(canvas.getByRole('button', { name: 'Save' })).toBeVisible();
    expect(canvas.queryByText('Organization feature')).not.toBeInTheDocument();
  },
};

export const GateCardWithEnterpriseOnSale: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      billingEntitlements: [],
    });
  },
  parameters: {
    msw: {
      handlers: [
        http.get(`${REACT_APP_SERVER_BASE_URL}/client-config`, () =>
          HttpResponse.json(mockedClientConfigWithThreePlansOnSale),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Enterprise feature')).toBeVisible();
    expect(
      canvas.getByText('Upgrade to Enterprise to create indexes.'),
    ).toBeVisible();
    expect(canvas.getByRole('link', { name: 'Enterprise' })).toBeVisible();
    expect(canvas.queryByText('Use indexes sparingly')).not.toBeInTheDocument();
    expect(
      canvas.queryByRole('button', { name: 'Save' }),
    ).not.toBeInTheDocument();
  },
};
