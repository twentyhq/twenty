import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { ComponentDecorator } from '@ui/testing';

import { SkeletonLine } from '../SkeletonLine';

const meta: Meta<typeof SkeletonLine> = {
  id: 'ui-feedback-skeleton-line',
  title: 'UI/Components/Feedback/SkeletonLine',
  component: SkeletonLine,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 400 },
  },
};

export default meta;
type Story = StoryObj<typeof SkeletonLine>;

export const Display: Story = {};

export const WideContainer: Story = {
  parameters: { container: { width: 712 } },
  play: async ({ canvasElement }) => {
    const line = canvasElement.querySelector('[data-skeleton]');

    await expect(
      canvasElement.querySelectorAll('[data-skeleton]'),
    ).toHaveLength(1);
    const availableWidth = line?.parentElement?.clientWidth ?? 0;

    await expect(line?.getBoundingClientRect().width).toBeCloseTo(
      Math.min(availableWidth * 0.4, 160),
      1,
    );
    await expect(line).toHaveStyle({ height: '16px' });
    await expect(line).toHaveAttribute('aria-hidden', 'true');
    await expect(line).toHaveAttribute('data-animated');
  },
};

export const Static: Story = {
  args: { isAnimated: false },
  parameters: { container: { width: 300 } },
  play: async ({ canvasElement }) => {
    const region = canvasElement.querySelector('[aria-live="polite"]');
    const line = canvasElement.querySelector('[data-skeleton]');

    await expect(region).toHaveAttribute('aria-busy', 'true');
    await expect(line?.getBoundingClientRect().width).toBeCloseTo(
      (region?.clientWidth ?? 0) * 0.4,
      1,
    );
    await expect(line).not.toHaveAttribute('data-animated');
  },
};
