import { HelmetProvider } from '@dr.pogodin/react-helmet';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { CoreWebhookContent } from '@/object-core/webhooks/components/CoreWebhookContent';
import { WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';
import { Toaster } from 'twenty-ui/components/feedback';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

import { graphqlMocks } from '~/testing/graphqlMocks';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const meta: Meta<typeof CoreWebhookContent> = {
  title: 'Modules/ObjectCore/Webhooks/CoreWebhookContent',
  component: CoreWebhookContent,
  decorators: [
    (Story) => (
      <HelmetProvider>
        <Story />
      </HelmetProvider>
    ),
    ComponentDecorator,
    PermissionFlagsDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
  ],
  parameters: {
    msw: graphqlMocks,
    permissionFlags: [
      PermissionFlagType.WEBHOOK_READ,
      PermissionFlagType.WEBHOOK_CREATE,
      PermissionFlagType.WEBHOOK_UPDATE,
      PermissionFlagType.WEBHOOK_DELETE,
      PermissionFlagType.ROLES,
    ],
  },
};

export default meta;

type Story = StoryObj<typeof CoreWebhookContent>;

export const CreateMode: Story = {
  args: {
    mode: WebhookFormMode.Create,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('New Webhook', undefined, { timeout: 3000 });
    await canvas.findByPlaceholderText('https://example.com/webhook');
    await canvas.findByPlaceholderText('Write a description');

    expect(
      canvas.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();
  },
};

export const InvalidEndpointUrl: Story = {
  args: {
    mode: WebhookFormMode.Create,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const endpointUrlInput = await canvas.findByPlaceholderText(
      'https://example.com/webhook',
      undefined,
      { timeout: 3000 },
    );

    await userEvent.click(endpointUrlInput);
    await userEvent.tab();
    expect(canvas.queryByText('URL is required')).not.toBeInTheDocument();

    await userEvent.type(endpointUrlInput, 'not a url');
    expect(
      canvas.queryByText('Please enter a valid URL'),
    ).not.toBeInTheDocument();

    await userEvent.tab();
    await canvas.findByText('Please enter a valid URL');

    await userEvent.clear(endpointUrlInput);
    await userEvent.type(endpointUrlInput, 'https://twenty.com/webhook');
    await waitFor(() =>
      expect(
        canvas.queryByText('Please enter a valid URL'),
      ).not.toBeInTheDocument(),
    );
  },
};

export const EditMode: Story = {
  args: {
    mode: WebhookFormMode.Edit,
    webhookId: '1234',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue(
      'https://api.slackbot.io/webhooks/twenty',
      undefined,
      {
        timeout: 3000,
      },
    );
    await canvas.findByDisplayValue('Slack notifications for lead updates');

    const allObjectsLabels = await canvas.findAllByText('All Objects');
    expect(allObjectsLabels).toHaveLength(2);
    await canvas.findByText('Created');
    await canvas.findByText('Updated');

    await canvas.findByRole('button', { name: 'Delete' });
  },
};

export const ReadOnly: Story = {
  args: {
    mode: WebhookFormMode.Edit,
    webhookId: '1234',
  },
  parameters: {
    permissionFlags: [PermissionFlagType.WEBHOOK_READ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const endpointUrlInput = await canvas.findByDisplayValue(
      'https://api.slackbot.io/webhooks/twenty',
      undefined,
      { timeout: 3000 },
    );

    expect(endpointUrlInput).toBeDisabled();
    expect(
      canvas.getByDisplayValue('Slack notifications for lead updates'),
    ).toBeDisabled();
    expect(canvas.getByDisplayValue('sample-secret')).toBeDisabled();
    expect(canvas.getByText('Admin')).toBeVisible();

    for (const name of ['Save', 'Delete', 'Remove filter']) {
      expect(canvas.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  },
};

export const EmptiedEndpointUrl: Story = {
  args: {
    mode: WebhookFormMode.Edit,
    webhookId: '1234',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const endpointUrlInput = await canvas.findByDisplayValue(
      'https://api.slackbot.io/webhooks/twenty',
      undefined,
      { timeout: 3000 },
    );

    await userEvent.clear(endpointUrlInput);
    await userEvent.tab();
    await canvas.findByText('URL is required');
  },
};

export const EntityPicker: Story = {
  args: {
    mode: WebhookFormMode.Edit,
    webhookId: '1234',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const [trigger] = await canvas.findAllByRole(
      'button',
      { name: 'All Objects' },
      { timeout: 3000 },
    );

    await userEvent.click(trigger);
    const picker = await body.findByRole('dialog', { name: 'Select entity' });
    const search = within(picker).getByRole('searchbox', { name: 'Search' });

    await waitFor(() => expect(search).toHaveFocus());
    expect(
      within(picker).getByRole('group', { name: 'Core Objects' }),
    ).toBeVisible();
    expect(
      within(picker).getByRole('group', { name: 'Metadata' }),
    ).toBeVisible();

    await userEvent.type(search, 'compan');
    expect(
      within(picker).queryByRole('group', { name: 'Metadata' }),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(picker).getByRole('button', { name: 'Companies' }),
      ).toHaveAttribute('data-highlighted'),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(picker).not.toBeInTheDocument());
    expect(trigger).toHaveTextContent('Companies');

    await userEvent.click(trigger);
    const reopenedPicker = await body.findByRole('dialog', {
      name: 'Select entity',
    });

    expect(
      within(reopenedPicker).getByRole('searchbox', { name: 'Search' }),
    ).toHaveValue('');
    expect(
      within(reopenedPicker).getByRole('button', {
        name: 'Companies',
        pressed: true,
      }),
    ).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(reopenedPicker).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const QueryError: Story = {
  args: {
    mode: WebhookFormMode.Edit,
    webhookId: 'unavailable-webhook',
  },
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster getToastProps={() => ({ progress: 100 })} />
      </>
    ),
  ],
  parameters: {
    msw: {
      handlers: [
        graphql.query('GetWebhook', () =>
          HttpResponse.json({
            errors: [{ message: 'Connection lost' }],
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement.ownerDocument.body);
    const toast = await canvas.findByRole('status');

    expect(toast).toHaveTextContent('Failed to load webhook');
    expect(canvas.getAllByRole('status')).toHaveLength(1);
    expect(canvas.queryByText('Connection lost')).not.toBeInTheDocument();
  },
};
