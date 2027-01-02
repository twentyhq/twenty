import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Button } from 'twenty-ui/primitives/input';
import { IconBuildingSkyscraper, IconUser } from 'twenty-ui/icon';
import { AVATAR_URL_MOCK, ComponentDecorator } from 'twenty-ui/testing';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';

const meta: Meta<typeof AvatarOrIcon> = {
  title: 'UI/Data Display/AvatarOrIcon',
  component: AvatarOrIcon,
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof AvatarOrIcon>;

export const Default: Story = {
  args: {
    name: 'JD',
    colorSeed: 'John Doe',
  },
};

export const WithAvatar: Story = {
  args: {
    src: AVATAR_URL_MOCK,
    name: 'JD',
    colorSeed: 'John Doe',
  },
};

export const WithIcon: Story = {
  args: {
    Icon: IconUser,
  },
};

export const WithIconBackground: Story = {
  args: {
    Icon: IconBuildingSkyscraper,
    IconBackgroundColor: 'var(--t-background-inverted-secondary)',
  },
};

export const DecorativeIconInButton: Story = {
  render: () => (
    <Button startIcon={<AvatarOrIcon Icon={IconUser} />}>Open person</Button>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();
    expect(canvas.getAllByRole('button')).toHaveLength(1);
    await user.tab();
    expect(canvas.getByRole('button', { name: 'Open person' })).toHaveFocus();
  },
};
