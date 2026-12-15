import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { IconBuildingSkyscraper } from '@ui/icon';
import { ComponentDecorator } from '@ui/testing';
import { THEME_COMMON, themeCssVariables } from '@ui/theme';

import { ColoredIcon } from '../ColoredIcon';

const meta = {
  title: 'UI/Components/Data display/ColoredIcon/Interactions',
  component: ColoredIcon,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  args: { Icon: IconBuildingSkyscraper },
  render: (args) => (
    <span data-testid="icon-container">
      <ColoredIcon {...args} />
    </span>
  ),
} satisfies Meta<typeof ColoredIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThemeDefaults: Story = {
  args: { color: 'blue' },
  play: async ({ canvasElement }) => {
    const icon =
      within(canvasElement).getByTestId('icon-container').firstElementChild;

    await expect(icon).toHaveAttribute(
      'stroke',
      themeCssVariables.color.blue10,
    );
    await expect(icon).toHaveAttribute(
      'width',
      String(THEME_COMMON.icon.size.md),
    );
    await expect(icon).toHaveAttribute(
      'stroke-width',
      String(THEME_COMMON.icon.stroke.md),
    );
  },
};

export const MissingColor: Story = {
  args: { size: 20, stroke: 1.6 },
  play: async ({ canvasElement }) => {
    const icon =
      within(canvasElement).getByTestId('icon-container').firstElementChild;

    await expect(icon).toHaveAttribute(
      'stroke',
      themeCssVariables.color.gray10,
    );
    await expect(icon).toHaveAttribute('width', '20');
    await expect(icon).toHaveAttribute('stroke-width', '1.6');
  },
};

export const NullColor: Story = {
  ...MissingColor,
  args: { ...MissingColor.args, color: null },
};

export const UnknownColor: Story = {
  ...MissingColor,
  args: { ...MissingColor.args, color: 'unknown' },
};
