import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { AppPath } from 'twenty-shared/types';

import { PermissionFlagType } from '~/generated-metadata/graphql';
import { WebhookCoreShowPage } from '~/pages/object-core/WebhookCoreShowPage';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/ObjectCore/WebhookCoreShowPage',
  component: WebhookCoreShowPage,
  decorators: [PermissionFlagsDecorator, PageDecorator],
  args: {
    routePath: AppPath.WebhookShowPage,
    routeParams: { ':webhookId': '1234' },
  },
  parameters: {
    msw: graphqlMocks,
    permissionFlags: [
      PermissionFlagType.WEBHOOK_READ,
      PermissionFlagType.WEBHOOK_UPDATE,
      PermissionFlagType.WEBHOOK_DELETE,
      PermissionFlagType.ROLES,
    ],
  },
};

export default meta;

export type Story = StoryObj<typeof WebhookCoreShowPage>;

export const Default: Story = {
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
