import { type Meta, type StoryObj } from '@storybook/react-vite';
import { ComponentDecorator } from 'twenty-ui/testing';

import { EventCardMessageSkeleton } from '@/activities/timeline-activities/rows/message/components/EventCardMessageSkeleton';

const meta: Meta<typeof EventCardMessageSkeleton> = {
  title: 'Modules/TimelineActivities/Rows/Message/EventCardMessageSkeleton',
  component: EventCardMessageSkeleton,
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof EventCardMessageSkeleton>;

export const Default: Story = {};
