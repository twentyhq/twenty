import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { ApprovalCard } from '@ui/components/feedback/ApprovalCard/ApprovalCard';
import { Button } from '@ui/primitives/input/Button/Button';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof ApprovalCard> = {
  id: 'ui-feedback-approvalcard-interactions',
  title: 'UI/Components/Feedback/ApprovalCard/Interactions',
  component: ApprovalCard,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 480 },
  },
};

export default meta;
type Story = StoryObj<typeof ApprovalCard>;

export const Slots: Story = {
  args: {
    title: 'Decline booking',
    hint: 'The guest gets an email',
    actions: <Button size="sm">{'Decline'}</Button>,
    children: 'Intro call with Ada',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('Decline booking')).toBeVisible();
    await expect(canvas.getByText('Intro call with Ada')).toBeVisible();
    await expect(canvas.getByText('The guest gets an email')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Decline' })).toBeVisible();
  },
};

export const DecorativeIcon: Story = {
  args: {
    title: 'Decline booking',
    icon: <svg role="img" aria-label="Calendar" />,
    children: 'Intro call with Ada',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvasElement.querySelector('svg')).toBeInTheDocument();
    await expect(canvas.queryByRole('img', { name: 'Calendar' })).toBeNull();
  },
};

export const ContentOnly: Story = {
  args: {
    children: 'Only content',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('Only content')).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};
