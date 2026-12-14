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

export const ScrollableContent: Story = {
  render: (args) => (
    <>
      <div hidden>
        <ApprovalCard>Previous draft</ApprovalCard>
      </div>
      <ApprovalCard {...args} />
    </>
  ),
  args: {
    style: ApprovalCard.getScrollStyle('200px'),
    title: 'Review meetings',
    actions: <Button size="sm">Confirm</Button>,
    children: Array.from({ length: 12 }, (_, index) => (
      <div key={index}>Meeting {index + 1}</div>
    )),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByText('Review meetings');
    const action = canvas.getByRole('button', { name: 'Confirm' });
    const lastMeeting = canvas.getByText('Meeting 12');
    await expect(
      ApprovalCard.getVisibleContent(canvasElement),
    ).toContainElement(lastMeeting);
    const titleTop = title.getBoundingClientRect().top;
    const actionTop = action.getBoundingClientRect().top;

    await expect(lastMeeting.getBoundingClientRect().top).toBeGreaterThan(
      actionTop,
    );
    lastMeeting.scrollIntoView({ block: 'nearest' });

    await expect(lastMeeting.getBoundingClientRect().bottom).toBeLessThan(
      actionTop,
    );
    await expect(title.getBoundingClientRect().top).toBe(titleTop);
    await expect(action.getBoundingClientRect().top).toBe(actionTop);
  },
};
