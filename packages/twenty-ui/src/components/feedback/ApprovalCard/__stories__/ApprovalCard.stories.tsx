import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { ApprovalCard } from '@ui/components/feedback/ApprovalCard/ApprovalCard';
import { IconCalendarEvent, IconMail } from '@ui/icon';
import { Button } from '@ui/primitives/input/Button/Button';
import { ComponentDecorator } from '@ui/testing';
import { themeCssVariables } from '@ui/theme';

const onDecline = fn();

const meta: Meta<typeof ApprovalCard> = {
  id: 'ui-feedback-approvalcard',
  title: 'UI/Components/Feedback/ApprovalCard',
  component: ApprovalCard,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 480 },
  },
};

export default meta;
type Story = StoryObj<typeof ApprovalCard>;

export const Default: Story = {
  args: {
    title: 'Decline booking',
    icon: <IconCalendarEvent size={themeCssVariables.icon.size.md} />,
    hint: 'The guest gets a cancellation email',
    children: 'Intro call with Ada Lovelace, Tuesday 10:00',
    actions: (
      <>
        <Button size="sm">{'Keep it'}</Button>
        <Button size="sm" variant="solid" color="danger" onClick={onDecline}>
          {'Decline'}
        </Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Decline' }),
    );

    await expect(onDecline).toHaveBeenCalled();
  },
};

export const PlainContent: Story = {
  args: {
    title: 'Send email',
    icon: <IconMail size={themeCssVariables.icon.size.md} />,
    contentVariant: 'plain',
    children: 'Hi Ada, here is the deck we discussed.',
    actions: (
      <>
        <Button size="sm">{'Discard'}</Button>
        <Button size="sm">{'Save as draft'}</Button>
        <Button size="sm" variant="solid" color="accent">
          {'Send'}
        </Button>
      </>
    ),
  },
};
