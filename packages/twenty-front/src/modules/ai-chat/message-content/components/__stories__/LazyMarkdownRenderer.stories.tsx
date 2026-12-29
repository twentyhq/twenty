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
    text: '# Pipeline review\n\nThree deals moved forward this week.\n\n## What changed\n\n- Northwind moved to Proposal\n\n### Next steps\n\n1. Send the contract with `terms-v2`\n\n#### Owner\n\n##### Notes\n\n###### Footnote',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = await canvas.findByRole('heading', { level: 1 });
    const style = getComputedStyle(title);

    expect(title).toHaveStyle({
      fontSize: style.getPropertyValue('--t-heading-title-size'),
      lineHeight: style.getPropertyValue('--t-heading-title-line-height'),
    });
    expect(canvas.getByRole('heading', { level: 2 })).toHaveStyle({
      fontSize: style.getPropertyValue('--t-heading-page-size'),
      lineHeight: style.getPropertyValue('--t-heading-page-line-height'),
    });
    expect(canvas.getByRole('heading', { level: 3 })).toHaveStyle({
      fontSize: style.getPropertyValue('--t-heading-section-size'),
      lineHeight: style.getPropertyValue('--t-heading-section-line-height'),
    });
    const item = canvas.getByText(/Send the contract with/);

    expect(canvas.getByText('terms-v2')).toHaveStyle({
      fontSize: getComputedStyle(item).fontSize,
    });

    for (const level of [4, 5, 6] as const) {
      expect(canvas.getByRole('heading', { level })).toHaveStyle({
        fontSize: style.getPropertyValue('--t-heading-section-size'),
        fontWeight: style.getPropertyValue('--t-heading-section-weight'),
        lineHeight: style.getPropertyValue('--t-heading-section-line-height'),
      });
    }
  },
};

export const WithCodeInHeadings: Story = {
  args: {
    displayMode: 'chat',
    text: '# Run `sync-all`\n\n## Check `quota`\n\n### Read `logs`',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const titleCode = await canvas.findByText('sync-all');
    const style = getComputedStyle(titleCode);

    expect(titleCode).toHaveStyle({
      fontSize: style.getPropertyValue('--t-heading-title-size'),
    });
    expect(canvas.getByText('quota')).toHaveStyle({
      fontSize: style.getPropertyValue('--t-heading-page-size'),
    });
    expect(canvas.getByText('logs')).toHaveStyle({
      fontSize: style.getPropertyValue('--t-heading-section-size'),
    });
  },
};
