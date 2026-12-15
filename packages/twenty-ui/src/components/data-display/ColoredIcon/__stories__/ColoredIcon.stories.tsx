import { type Meta, type StoryObj } from '@storybook/react-vite';

import { IconBuildingSkyscraper, IconFolder, IconLink } from '@ui/icon';
import { Text } from '@ui/primitives/typography/Text/Text';
import { ComponentDecorator } from '@ui/testing';
import { MAIN_COLOR_NAMES, themeCssVariables } from '@ui/theme';

import { ColoredIcon } from '../ColoredIcon';

const meta = {
  title: 'UI/Components/Data display/ColoredIcon',
  component: ColoredIcon,
  decorators: [ComponentDecorator],
  argTypes: {
    Icon: { control: false },
    color: { control: 'select', options: MAIN_COLOR_NAMES },
  },
  args: { Icon: IconBuildingSkyscraper, color: 'blue' },
} satisfies Meta<typeof ColoredIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Display: Story = {
  render: (args) => (
    <Text
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: themeCssVariables.spacing[2],
      }}
    >
      <ColoredIcon {...args} />
      Companies
    </Text>
  ),
};

export const Folder: Story = { args: { Icon: IconFolder, color: 'orange' } };
export const Link: Story = { args: { Icon: IconLink, color: 'green' } };
