import { type Meta, type StoryObj } from '@storybook/react-vite';

import { SKELETON_HEIGHT_SIZES } from '@ui/primitives/feedback';
import { ComponentDecorator } from '@ui/testing';
import { themeCssVariables } from '@ui/theme';

import { SkeletonLine } from '../SkeletonLine';

const meta: Meta<typeof SkeletonLine> = {
  id: 'ui-feedback-skeleton-line',
  title: 'UI/Components/Feedback/SkeletonLine',
  component: SkeletonLine,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 400 },
    controls: { include: ['width', 'height', 'count', 'gap', 'animated'] },
  },
  argTypes: {
    count: { control: { type: 'number', min: 1, step: 1 } },
  },
  render: (args) => (
    <div style={{ width: '100%' }}>
      <SkeletonLine {...args} />
    </div>
  ),
};

export default meta;
type Story = StoryObj<typeof SkeletonLine>;

export const Display: Story = {
  args: { width: '40%', height: SKELETON_HEIGHT_SIZES.s },
};

export const MultipleLines: Story = {
  args: {
    count: 3,
    height: SKELETON_HEIGHT_SIZES.s,
    gap: themeCssVariables.spacing[2],
  },
};

export const Static: Story = {
  args: { ...Display.args, animated: false },
};
