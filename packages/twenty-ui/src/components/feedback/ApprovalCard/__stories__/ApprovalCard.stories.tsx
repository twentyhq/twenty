import { type Meta, type StoryObj } from '@storybook/react-vite';

import { ApprovalCard } from '@ui/components/feedback/ApprovalCard/ApprovalCard';
import { IconCalendarEvent, IconMail, IconUser } from '@ui/icon';
import { Chip } from '@ui/primitives/data-display/Chip/Chip';
import { Button } from '@ui/primitives/input/Button/Button';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';
import { themeCssVariables } from '@ui/theme';

const meta: Meta<typeof ApprovalCard> = {
  id: 'ui-feedback-approvalcard',
  title: 'UI/Components/Feedback/ApprovalCard',
  component: ApprovalCard,
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 480 },
  },
};

export default meta;
type Story = StoryObj<typeof ApprovalCard>;

export const Display: Story = {
  args: {
    title: 'Decline booking',
    icon: <IconCalendarEvent size={themeCssVariables.icon.size.md} />,
    hint: 'The guest gets a cancellation email',
    children: 'Intro call with Ada Lovelace, Tuesday 10:00',
    actions: (
      <>
        <Button size="sm">{'Keep it'}</Button>
        <Button size="sm" variant="solid" color="danger">
          {'Decline'}
        </Button>
      </>
    ),
  },
};

export const TitleEndElement: Story = {
  args: {
    title: 'Update',
    titleEndElement: <Chip>{'Ada Lovelace'}</Chip>,
    icon: <IconUser size={themeCssVariables.icon.size.md} />,
    children: 'Job title: Analyst → Lead engineer',
    actions: (
      <>
        <Button size="sm">{'Skip'}</Button>
        <Button size="sm" variant="solid" color="accent">
          {'Update'}
        </Button>
      </>
    ),
  },
};

export const PlainContent: Story = {
  args: {
    title: 'Send email',
    icon: <IconMail size={themeCssVariables.icon.size.md} />,
    isContentBoxed: false,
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
