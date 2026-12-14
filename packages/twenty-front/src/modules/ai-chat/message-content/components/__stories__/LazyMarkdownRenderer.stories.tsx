import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { LazyMarkdownRenderer } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';

const meta: Meta<typeof LazyMarkdownRenderer> = {
  title: 'Modules/AI/LazyMarkdownRenderer',
  component: LazyMarkdownRenderer,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 500 },
  },
};

export default meta;
type Story = StoryObj<typeof LazyMarkdownRenderer>;

export const WithMarkdownImage: Story = {
  args: {
    text: 'Here is the chart ![x](https://example.com/a.png)',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText(/Here is the chart/)).toBeVisible();
    expect(canvas.queryByRole('img')).not.toBeInTheDocument();
  },
};
