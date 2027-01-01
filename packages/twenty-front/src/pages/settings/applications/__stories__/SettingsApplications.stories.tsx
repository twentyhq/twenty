import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { type ApplicationCategory } from 'twenty-shared/application';
import { expect, within } from 'storybook/test';

import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

import { type FindManyMarketplaceAppsQuery } from '~/generated-metadata/graphql';
import { SettingsApplications } from '~/pages/settings/applications/SettingsApplications';

const buildMarketplaceApp = ({
  name,
  description,
  categories,
  author = 'Twenty',
  hasMcpServers = false,
}: {
  name: string;
  description: string;
  categories: ApplicationCategory[];
  author?: string;
  hasMcpServers?: boolean;
}): FindManyMarketplaceAppsQuery['findManyMarketplaceApps'][number] => ({
  __typename: 'MarketplaceApp',
  id: name,
  name,
  description,
  author,
  categories,
  logoUrl: null,
  connectUrl: null,
  sourcePackage: null,
  isListed: true,
  hasMcpServers,
});

const MARKETPLACE_APPS = [
  buildMarketplaceApp({
    name: 'Call Recorder',
    description: 'Capture every customer conversation automatically.',
    categories: ['Calls & meetings'],
  }),
  buildMarketplaceApp({
    name: 'People Data Labs',
    description: 'Enrich People and Companies with People Data Labs data.',
    categories: ['Data & enrichment'],
  }),
  buildMarketplaceApp({
    name: 'Slack',
    description: 'Your CRM, in the conversation.',
    categories: ['Talk to Twenty'],
  }),
  buildMarketplaceApp({
    name: 'Teams',
    description: 'Sync Microsoft Teams meeting transcripts.',
    categories: ['Calls & meetings', 'Talk to Twenty'],
  }),
  buildMarketplaceApp({
    name: 'Linear',
    description: 'Manage issues, projects & team workflows in Linear',
    categories: ['Productivity'],
    author: 'Linear',
    hasMcpServers: true,
  }),
  buildMarketplaceApp({
    name: 'Stripe',
    description: 'Payment processing and financial infrastructure tools',
    categories: ['Customer insights'],
    author: 'Stripe',
    hasMcpServers: true,
  }),
  buildMarketplaceApp({
    name: 'Telegram',
    description:
      'Your Telegram conversations on the people and companies they are about, and Twenty in a direct message with the bot.',
    categories: ['Messaging channels', 'Talk to Twenty'],
  }),
  buildMarketplaceApp({
    name: 'WhatsApp',
    description:
      'Your WhatsApp conversations, on the people and companies they are about.',
    categories: ['Messaging channels'],
  }),
];

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/Applications/SettingsApplications',
  component: SettingsApplications,
  decorators: [PageDecorator],
  args: { routePath: '/settings/applications' },
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
  },
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        graphql.query('FindManyMarketplaceApps', () =>
          HttpResponse.json({
            data: { findManyMarketplaceApps: MARKETPLACE_APPS },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsApplications>;

export const MarketplaceGroupedByCategory: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByRole(
        'heading',
        { name: 'Talk to Twenty' },
        { timeout: 3000 },
      ),
    ).toBeVisible();
    expect(canvas.getAllByText('Telegram')).toHaveLength(2);
  },
};
