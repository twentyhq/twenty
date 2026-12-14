import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { BooleanValue } from '@ui/components';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof BooleanValue> = {
  id: 'ui-data-display-booleanvalue',
  title: 'UI/Components/Data display/BooleanValue',
  component: BooleanValue,
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    value: true,
    trueLabel: 'True',
    falseLabel: 'False',
  },
  argTypes: {
    className: { control: false },
    value: { control: 'inline-radio', options: [true, false, null] },
  },
};

export default meta;

type Story = StoryObj<typeof BooleanValue>;

export const Display: Story = {};

export const False: Story = {
  args: { value: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('False')).toBeVisible();
  },
};

export const Empty: Story = {
  args: { value: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByText('True')).not.toBeInTheDocument();
    await expect(canvas.queryByText('False')).not.toBeInTheDocument();
  },
};

export const CatalogDark: Story = {
  globals: { colorScheme: 'dark' },
  tags: ['!autodocs'],
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      <BooleanValue {...args} value />
      <BooleanValue {...args} value={false} />
    </div>
  ),
};

export const RightToLeft: Story = {
  args: { dir: 'rtl', trueLabel: 'نعم', falseLabel: 'لا' },
  play: async ({ canvasElement }) => {
    const label = within(canvasElement).getByText('نعم');
    const icon = label.parentElement?.querySelector('svg');

    await expect(icon).toBeDefined();
    await expect(icon?.getBoundingClientRect().left).toBeGreaterThan(
      label.getBoundingClientRect().left,
    );
  },
};
