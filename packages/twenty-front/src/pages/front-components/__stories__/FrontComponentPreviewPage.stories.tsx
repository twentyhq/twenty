import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { AppPath } from 'twenty-shared/types';

import {
  frontComponentPreviewHandlers,
  seedFrontComponentPreviewWorkspace,
} from '@/ai-chat/tool-calls/components/__mocks__/aiChatFrontComponentPreviewMocks';
import { FrontComponentPreviewPage } from '~/pages/front-components/FrontComponentPreviewPage';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const meta = {
  title: 'Pages/FrontComponents/FrontComponentPreviewPage',
  component: FrontComponentPreviewPage,
  decorators: [PageDecorator],
  beforeEach: () => seedFrontComponentPreviewWorkspace(),
  args: { routePath: AppPath.FrontComponentPreview },
  parameters: {
    msw: {
      handlers: [...frontComponentPreviewHandlers, ...graphqlMocks.handlers],
    },
  },
} satisfies Meta<PageDecoratorArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LinkedDraft: Story = {
  args: {
    routeParams: { ':draftId': '20202020-0000-4000-8000-000000000001' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole(
        'button',
        { name: 'Count: 0' },
        { timeout: 30000 },
      ),
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: /approve|publish/i }),
    ).not.toBeInTheDocument();
  },
};

export const InvalidLink: Story = {
  args: { routeParams: { ':draftId': 'invalid' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText('Invalid preview link.'),
    ).toBeVisible();
    await expect(canvas.queryByText('Sample data')).not.toBeInTheDocument();
  },
};
