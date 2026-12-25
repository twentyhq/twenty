import { type Meta, type StoryObj } from '@storybook/react-vite';
import { ComponentDecorator } from 'twenty-ui/testing';

import { EventCardCalendarEventSkeleton } from '@/activities/timeline-activities/rows/calendar/components/EventCardCalendarEventSkeleton';

const meta: Meta<typeof EventCardCalendarEventSkeleton> = {
  title:
    'Modules/TimelineActivities/Rows/CalendarEvent/EventCardCalendarEventSkeleton',
  component: EventCardCalendarEventSkeleton,
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof EventCardCalendarEventSkeleton>;

export const Default: Story = {};
