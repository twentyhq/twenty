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

const LONG_LINK_ARGS = {
  href: 'https://twenty.com/developers/extend/apps/layout/front-components',
  children: 'twenty.com/developers/extend/apps/layout/front-components',
};

const expectTruncatedTo200Pixels = async ({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}) => {
  const link = within(canvasElement).getByRole('link');

  await expect(link.getBoundingClientRect().width).toBe(200);
  await expect(getComputedStyle(link).textOverflow).toBe('ellipsis');
  await expect(link.scrollWidth).toBeGreaterThan(link.clientWidth);
};

export const Truncated: Story = {
  args: LONG_LINK_ARGS,
  render: (args) => (
    <div style={{ display: 'flex', width: 200 }}>
      <TextLink {...args} />
    </div>
  ),
  play: expectTruncatedTo200Pixels,
};

export const TruncatedInBlock: Story = {
  args: LONG_LINK_ARGS,
  render: (args) => (
    <p style={{ width: 200 }}>
      <TextLink {...args} />
    </p>
  ),
  play: expectTruncatedTo200Pixels,
};

export const InSentence: Story = {
  render: (args) => (
    <p>
      Write to <TextLink {...args} /> for access.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link');
    const paragraph = link.parentElement;

    await expect(link.getBoundingClientRect().width).toBeLessThan(
      paragraph?.getBoundingClientRect().width ?? 0,
    );
    await expect(paragraph?.getClientRects()).toHaveLength(1);
    await expect(link.getBoundingClientRect().top).toBe(
      paragraph?.getBoundingClientRect().top,
    );
  },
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
