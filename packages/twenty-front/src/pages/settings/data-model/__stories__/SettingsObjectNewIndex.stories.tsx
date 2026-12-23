import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';
import { SettingsObjectNewIndex } from '~/pages/settings/data-model/new-index/SettingsObjectNewIndex';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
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
  },
};

export const WithoutCustomIndexesEntitlement: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      billingEntitlements: [],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByRole('heading', { name: 'Off the beaten path' }),
    ).toBeVisible();
    expect(canvas.queryByText('Use indexes sparingly')).not.toBeInTheDocument();
  },
};
