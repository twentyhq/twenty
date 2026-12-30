import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, within } from 'storybook/test';

import { SettingsEventTypesSection } from '@/settings/data-model/event-types/components/SettingsEventTypesSection';
import { ComponentDecorator } from 'twenty-ui/testing';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

const buildEventType = ({
  id,
  name,
  label,
}: {
  id: string;
  name: string;
  label: string;
}) => ({
  __typename: 'EventMetadata',
  id,
  universalIdentifier: id,
  applicationId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  name,
  label,
  description: null,
  icon: null,
  supportsTriggers: true,
  canStartTrigger: true,
  schema: { type: 'object', properties: { action: { type: 'string' } } },
});

const meta: Meta<typeof SettingsEventTypesSection> = {
  title: 'Modules/Settings/DataModel/SettingsEventTypesSection',
  component: SettingsEventTypesSection,
  decorators: [MemoryRouterDecorator, ComponentDecorator],
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindManyEventMetadata', () =>
          HttpResponse.json({
            data: {
              findManyEventMetadata: [
                buildEventType({
                  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
                  name: 'webhookDelivered',
                  label: 'Webhook delivered',
                }),
                buildEventType({
                  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
                  name: 'impersonation',
                  label: 'Impersonation',
                }),
              ],
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;

type Story = StoryObj<typeof SettingsEventTypesSection>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Impersonation')).toBeVisible();
    expect(canvas.getByText('Webhook delivered')).toBeVisible();
  },
};

export const FilteredBySearch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Impersonation');
    const searchInput = canvas.getByPlaceholderText(
      'Search for an event type...',
    );

    await userEvent.type(searchInput, 'webhook');
    expect(canvas.getByText('Webhook delivered')).toBeVisible();
    expect(canvas.queryByText('Impersonation')).not.toBeInTheDocument();

    await userEvent.type(searchInput, ' missing');
    expect(canvas.getByText('No event types found')).toBeVisible();
  },
};

export const LoadError: Story = {
  // Stories share one Apollo cache, and cached event types would hide the error
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindManyEventMetadata', () =>
          HttpResponse.json({ errors: [{ message: 'Failed to load' }] }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText(/could not be loaded/)).toBeVisible();
    expect(canvas.getByRole('button', { name: 'Retry' })).toBeVisible();
  },
};
