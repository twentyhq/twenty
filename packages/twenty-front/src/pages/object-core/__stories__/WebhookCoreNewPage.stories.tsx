import { type Meta, type StoryObj } from '@storybook/react-vite';
import { within } from 'storybook/test';
import { AppPath } from 'twenty-shared/types';

import { PermissionFlagType } from '~/generated-metadata/graphql';
import { WebhookCoreNewPage } from '~/pages/object-core/WebhookCoreNewPage';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/ObjectCore/WebhookCoreNewPage',
  component: WebhookCoreNewPage,
  decorators: [PermissionFlagsDecorator, PageDecorator],
  args: {
    routePath: AppPath.WebhookNewPage,
  },
  parameters: {
    msw: graphqlMocks,
    permissionFlags: [
      PermissionFlagType.WEBHOOK_READ,
      PermissionFlagType.WEBHOOK_CREATE,
      PermissionFlagType.ROLES,
    ],
  },
};

export default meta;

export type Story = StoryObj<typeof WebhookCoreNewPage>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('New Webhook', undefined, { timeout: 3000 });
    await canvas.findByText(
      'We will send a POST request to this endpoint for each new event in application/json format',
    );
    await canvas.findByPlaceholderText('https://example.com/webhook');
  },
};
