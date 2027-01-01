import { type Meta, type StoryObj } from '@storybook/react-vite';
import { http, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';
import { SettingsObjectIndexes } from '~/pages/settings/data-model/SettingsObjectIndexes';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedClientConfigWithThreePlansOnSale } from '~/testing/mock-data/config';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/DataModel/SettingsObjectIndexes',
  component: SettingsObjectIndexes,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/objects/:objectNamePlural/object-indexes',
    routeParams: { ':objectNamePlural': 'companies' },
  },
  parameters: {
    msw: graphqlMocks,
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsObjectIndexes>;

export const HideSystemIndexes: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    const filterButton = await canvas.findByRole('button', { name: 'Filter' });

    expect(await canvas.findByText('Account Owner')).toBeVisible();
    await userEvent.click(filterButton);
    const filterPanel = await body.findByRole('dialog', { name: 'Filter' });
    const hideSystemIndexes = within(filterPanel).getByRole('switch', {
      name: 'Hide system indexes',
    });

    await userEvent.click(hideSystemIndexes);
    expect(hideSystemIndexes).toBeChecked();
    expect(filterPanel).toBeVisible();
    await waitFor(() =>
      expect(canvas.queryByText('Account Owner')).not.toBeInTheDocument(),
    );

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(filterPanel).not.toBeInTheDocument());
    await waitFor(() => expect(filterButton).toHaveFocus());
  },
};

export const AddIndexWithCustomIndexesEntitlement: Story = {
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

    expect(
      await canvas.findByRole('link', { name: 'Add Index' }),
    ).toBeVisible();
    expect(
      canvas.queryByRole('link', { name: 'Organization' }),
    ).not.toBeInTheDocument();
  },
};

export const AddIndexLockedWithEnterpriseOnSale: Story = {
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

    expect(
      await canvas.findByRole('button', { name: 'Add Index' }),
    ).toBeDisabled();
    expect(
      await canvas.findByRole('link', { name: 'Enterprise' }),
    ).toBeVisible();
    expect(await canvas.findByText('Account Owner')).toBeVisible();
  },
};
