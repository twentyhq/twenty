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

export const WithHeadings: Story = {
  args: {
    displayMode: 'chat',
    text: '# Pipeline review\n\nThree deals moved forward this week.\n\n## What changed\n\n- Northwind moved to Proposal\n\n### Next steps\n\n1. Send the contract with `terms-v2`',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = await canvas.findByRole('heading', { level: 1 });
    const style = getComputedStyle(title);

    expect(title).toHaveStyle({
      fontSize: style.getPropertyValue('--t-text-title-size'),
      lineHeight: style.getPropertyValue('--t-text-title-line-height'),
    });
    expect(canvas.getByRole('heading', { level: 2 })).toHaveStyle({
      fontSize: style.getPropertyValue('--t-text-page-size'),
      lineHeight: style.getPropertyValue('--t-text-page-line-height'),
    });
    expect(canvas.getByRole('heading', { level: 3 })).toHaveStyle({
      fontSize: style.getPropertyValue('--t-text-section-size'),
      lineHeight: style.getPropertyValue('--t-text-section-line-height'),
    });
    expect(canvas.getByText('terms-v2')).toHaveStyle({
      fontSize: style.getPropertyValue('--t-text-description-size'),
    });
  },
};
