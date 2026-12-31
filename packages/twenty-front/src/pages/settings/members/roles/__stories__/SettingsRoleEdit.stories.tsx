import { type Meta, type StoryObj } from '@storybook/react-vite';
import { delay, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { SETTINGS_ROLE_ITEM_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks, metadataGraphql } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

import { SettingsRoleEdit } from '~/pages/settings/members/roles/SettingsRoleEdit';

const GUEST_ROLE_ID = '7e1d1fc4-e9b2-4376-b052-0ddc77428863';
const OBJECT_RESTRICTED_ROLE_ID = '1e5b6baf-cd29-4d78-a3f1-55fb1fd27a81';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/Roles/SettingsRoleEdit',
  component: SettingsRoleEdit,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/members/roles/:roleId',
    routeParams: {
      ':roleId': '1',
    },
  },
  parameters: {
    msw: graphqlMocks,
  },
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsRoleEdit>;

export const Default: Story = {};

export const ObjectOverrideExpandsInPlace: Story = {
  args: {
    routeParams: {
      ':roleId': OBJECT_RESTRICTED_ROLE_ID,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overrideRow = await canvas.findByRole(
      'button',
      { name: /Rockets/ },
      { timeout: 5000 },
    );

    expect(overrideRow).toHaveAttribute('aria-expanded', 'false');
    expect(within(overrideRow).getByText('No access')).toBeVisible();

    await userEvent.click(overrideRow);

    await waitFor(() =>
      expect(overrideRow).toHaveAttribute('aria-expanded', 'true'),
    );
    expect(await canvas.findByText('All records')).toBeVisible();
    expect(canvas.getAllByText('All fields')).toHaveLength(2);
    expect(
      canvas.getByRole('button', { name: 'Remove override' }),
    ).toBeVisible();
    expect(
      canvas.getByRole('button', { name: 'New record-level permission' }),
    ).toBeVisible();
  },
};

export const WorkflowActions: Story = {
  args: {
    routeParams: {
      ':roleId': GUEST_ROLE_ID,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText('Workflows', undefined, { timeout: 5000 });

    // The draft is seeded from the saved role after the first render
    await waitFor(() =>
      expect(canvas.getAllByText('No access')).toHaveLength(
        SETTINGS_ROLE_ITEM_TYPES.length,
      ),
    );

    const [workflowsSelect] = canvas.getAllByText('No access');

    await userEvent.click(workflowsSelect);
    await userEvent.click(await body.findByRole('option', { name: 'Run' }));

    expect(await canvas.findByText('See, run')).toBeVisible();
  },
};

export const RoleAssignmentPickers: Story = {
  args: {
    routeParams: {
      ':roleId': OBJECT_RESTRICTED_ROLE_ID,
    },
  },
  parameters: {
    msw: {
      handlers: [
        metadataGraphql.query('FindManyAgents', () =>
          HttpResponse.json({ data: { findManyAgents: [] } }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole(
        'link',
        { name: 'Assignment' },
        { timeout: 5000 },
      ),
    );

    const assignToMember = await canvas.findByRole('button', {
      name: 'Assign to member',
    });

    expect(assignToMember).toBeDisabled();
    await userEvent.hover(assignToMember.parentElement as HTMLElement);
    expect(
      await body.findByText('All workspace members already have this role'),
    ).toBeVisible();
    await userEvent.unhover(assignToMember.parentElement as HTMLElement);

    const assignToAgent = canvas.getByRole('button', {
      name: 'Assign to agent',
    });

    await userEvent.click(assignToAgent);
    const agentPicker = await body.findByRole('dialog', {
      name: 'Assign to agent',
    });

    expect(
      await within(agentPicker).findByText('No agents available', undefined, {
        timeout: 3000,
      }),
    ).toBeVisible();
    await userEvent.type(
      within(agentPicker).getByRole('searchbox', { name: 'Search agents' }),
      'Sales',
    );
    expect(
      await within(agentPicker).findByText('No agents match your search'),
    ).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(agentPicker).not.toBeInTheDocument());
    await waitFor(() => expect(assignToAgent).toHaveFocus());

    await userEvent.click(
      canvas.getByRole('button', { name: 'Assign to API key' }),
    );
    const apiKeyPicker = await body.findByRole('dialog', {
      name: 'Assign to API key',
    });
    const search = within(apiKeyPicker).getByRole('searchbox', {
      name: 'Search API keys',
    });

    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.type(search, 'unknown');
    expect(
      await within(apiKeyPicker).findByText('No API keys match your search'),
    ).toBeVisible();
    await userEvent.clear(search);
    await userEvent.click(
      await within(apiKeyPicker).findByRole('button', { name: 'My api key' }),
    );

    await waitFor(() => expect(apiKeyPicker).not.toBeInTheDocument());
    const confirmation = await body.findByRole('dialog', {
      name: 'Assign My api key?',
    });

    await waitFor(() =>
      expect(confirmation).toContainElement(
        canvasElement.ownerDocument.activeElement as HTMLElement,
      ),
    );
  },
};

export const RoleAssignmentPickerLoading: Story = {
  args: {
    routeParams: {
      ':roleId': OBJECT_RESTRICTED_ROLE_ID,
    },
  },
  parameters: {
    msw: {
      handlers: [
        metadataGraphql.query('FindManyAgents', async () => {
          await delay('infinite');

          return HttpResponse.json({ data: { findManyAgents: [] } });
        }),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole(
        'link',
        { name: 'Assignment' },
        { timeout: 5000 },
      ),
    );
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Assign to agent' }),
    );
    const agentPicker = await body.findByRole('dialog', {
      name: 'Assign to agent',
    });

    expect(within(agentPicker).getByText('Loading...')).toBeVisible();
    expect(
      within(agentPicker).queryByText('No agents available'),
    ).not.toBeInTheDocument();
  },
};
