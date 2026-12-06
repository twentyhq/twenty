import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { TextLink } from '@ui/components';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof TextLink> = {
  id: 'ui-data-display-textlink',
  title: 'UI/Components/Data display/TextLink',
  component: TextLink,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 320 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    href: 'mailto:sarah.miller@initech.com',
    children: 'sarah.miller@initech.com',
    dir: 'ltr',
  },
  argTypes: {
    className: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof TextLink>;

export const Display: Story = {};

export const Phone: Story = {
  args: {
    href: 'tel:+33123456789',
    children: '+33 1 23 45 67 89',
  },
};

export const Truncated: Story = {
  args: {
    href: 'https://twenty.com/developers/extend/apps/layout/front-components',
    children: 'twenty.com/developers/extend/apps/layout/front-components',
    maxWidth: 200,
  },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link');

    await expect(link.getBoundingClientRect().width).toBe(200);
    await expect(getComputedStyle(link).textOverflow).toBe('ellipsis');
    await expect(link.scrollWidth).toBeGreaterThan(link.clientWidth);
  },
};

export const TruncatedInBlock: Story = {
  args: Truncated.args,
  render: (args) => (
    <p>
      <TextLink {...args} />
    </p>
  ),
  play: Truncated.play,
};

export const UnsafeDestination: Story = {
  args: {
    href: 'javascript:alert(1)',
    children: 'Unavailable destination',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByText('Unavailable destination'),
    ).not.toHaveAttribute('href');
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

export const CatalogDark: Story = {
  globals: { colorScheme: 'dark' },
  tags: ['!autodocs'],
};
