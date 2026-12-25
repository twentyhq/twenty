import { type Meta, type StoryObj } from '@storybook/react-vite';
import { ComponentDecorator } from 'twenty-ui/testing';

import { EventCardCallSkeleton } from '@/activities/timeline-activities/rows/call/components/EventCardCallSkeleton';

const meta: Meta<typeof EventCardCallSkeleton> = {
  title: 'Modules/TimelineActivities/Rows/Call/EventCardCallSkeleton',
  component: EventCardCallSkeleton,
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof EventCardCallSkeleton>;

export const Default: Story = {};
