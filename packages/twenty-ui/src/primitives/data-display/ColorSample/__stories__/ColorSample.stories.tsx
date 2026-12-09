import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { ColorSample } from '@ui/primitives/data-display/ColorSample/ColorSample';
import { Text } from '@ui/primitives/typography';
import { ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof ColorSample> = {
  title: 'UI/Data Display/ColorSample',
  component: ColorSample,
  decorators: [ComponentDecorator],
  args: { colorName: 'green' },
};

export default meta;
type Story = StoryObj<typeof ColorSample>;

export const Display: Story = {
  args: { colorName: 'red' },
  render: (args) => (
    <Text style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <ColorSample {...args} render={<span />} aria-hidden="true" />
      High priority
    </Text>
  ),
};

export const Default: Story = {
  args: { role: 'img', 'aria-label': 'Green' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Green' })).toHaveStyle({
      width: '14px',
      height: '14px',
      margin: '1px',
      borderRadius: '50%',
    });
  },
};

export const Medium: Story = {
  args: { size: 'md', role: 'img', 'aria-label': 'Green' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Green' })).toHaveStyle({
      width: '16px',
      height: '16px',
      margin: '0px',
    });
  },
};

export const CustomColor: Story = {
  args: {
    colorName: 'blue',
    color: '#123456',
    role: 'img',
    'aria-label': 'Brand blue',
    style: { width: 24 },
    render: <span />,
  },
  play: async ({ canvas }) => {
    const swatch = canvas.getByRole('img', { name: 'Brand blue' });

    await expect(swatch.tagName).toBe('SPAN');
    await expect(swatch).toHaveStyle({
      backgroundColor: 'rgb(18, 52, 86)',
      width: '24px',
      height: '14px',
      borderWidth: '1px',
    });
  },
};
