import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type CSSProperties } from 'react';

import { ApprovalCard } from '@ui/components/feedback/ApprovalCard/ApprovalCard';
import { CountPager } from '@ui/components/navigation/CountPager/CountPager';
import {
  IconCalendarEvent,
  IconHelpCircle,
  IconMail,
  IconUser,
} from '@ui/icon';
import { Chip } from '@ui/primitives/data-display/Chip/Chip';
import { Button } from '@ui/primitives/input/Button/Button';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';
import { themeCssVariables } from '@ui/theme';

const DOCKED_HOST_STYLE: CSSProperties &
  Record<`--dock-bottom-${string}`, string> = {
  '--dock-bottom-border-width': '0',
  '--dock-bottom-radius': '0',
  padding: `0 ${themeCssVariables.spacing[2]}`,
};

const COMPOSER_STYLE: CSSProperties = {
  border: `1px solid ${themeCssVariables.border.color.medium}`,
  borderRadius: themeCssVariables.border.radius.md,
  height: themeCssVariables.spacing[16],
};

const SECTION_STYLE: CSSProperties = {
  padding: themeCssVariables.spacing[2],
};

const TITLE_WITH_CHIP_STYLE: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  flexWrap: 'wrap',
  gap: themeCssVariables.spacing[1],
};

const DIVIDER_STYLE: CSSProperties = {
  background: themeCssVariables.border.color.light,
  height: 1,
};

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

export const TitleWithChip: Story = {
  args: {
    title: (
      <span style={TITLE_WITH_CHIP_STYLE}>
        {'Update'}
        <Chip>{'Ada Lovelace'}</Chip>
      </span>
    ),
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

export const Question: Story = {
  args: {
    title:
      'Which team should own the follow-up with Ada Lovelace once the contract is signed and the onboarding call is booked?',
    icon: <IconHelpCircle size={themeCssVariables.icon.size.md} />,
    hint: (
      <CountPager
        aria-label={'Questions'}
        index={0}
        count={2}
        onIndexChange={() => {}}
        positionText={'1/2'}
        previousLabel={'Previous'}
        nextLabel={'Next question'}
      />
    ),
    contentVariant: 'boxedFlush',
    children: (
      <>
        <div style={SECTION_STYLE}>{'Sales'}</div>
        <div style={SECTION_STYLE}>{'Customer success'}</div>
      </>
    ),
    actions: (
      <Button size="sm" variant="solid" color="accent">
        {'Next'}
      </Button>
    ),
  },
};

export const Decided: Story = {
  args: {
    title: 'Update person',
    children: 'Job title: Analyst → Lead engineer',
    hint: 'Approved. Feedback: use her work email next time',
  },
};

export const ContentOnly: Story = {
  args: {
    contentVariant: 'plain',
    children: (
      <>
        <div>{'Which team owns the follow-up? Sales'}</div>
        <div style={DIVIDER_STYLE} />
        <div>{'When should we call? Tuesday'}</div>
      </>
    ),
  },
};

export const Docked: Story = {
  args: Display.args,
  render: (args) => (
    <div>
      <div style={DOCKED_HOST_STYLE}>
        <ApprovalCard {...args} />
      </div>
      <div style={COMPOSER_STYLE} />
    </div>
  ),
};
