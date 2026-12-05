import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { LinkifiedText } from '@ui/components';
import { Text } from '@ui/primitives/typography/Text/Text';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof LinkifiedText> = {
  id: 'ui-data-display-linkifiedtext',
  title: 'UI/Components/Data display/LinkifiedText',
  component: LinkifiedText,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 320 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    children:
      'Kickoff notes are at https://twenty.com/docs and the agenda is in the invite.',
  },
  argTypes: {
    className: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof LinkifiedText>;

export const Display: Story = {};

export const PlainText: Story = {
  args: { children: 'No links in this description.' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByText('No links in this description.'),
    ).toBeVisible();
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

export const Clamped: Story = {
  render: (args) => (
    <Text truncate>
      <LinkifiedText {...args} />
    </Text>
  ),
};

const handleRowClick = fn();
const handleRowKeyDown = fn();

export const InsideClickableRow: Story = {
  render: (args) => (
    <div
      role="group"
      aria-label="Record row"
      onClick={handleRowClick}
      onKeyDown={handleRowKeyDown}
    >
      <LinkifiedText {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', {
      name: 'https://twenty.com/docs',
    });

    link.addEventListener('click', (event) => event.preventDefault(), {
      once: true,
    });
    await userEvent.click(link);
    await expect(handleRowClick).not.toHaveBeenCalled();
  },
};

export const CatalogDark: Story = {
  globals: { colorScheme: 'dark' },
  tags: ['!autodocs'],
};
