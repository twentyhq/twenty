import { type Meta, type StoryObj } from '@storybook/react-vite';
import { within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { EventCardCallContent } from '@/activities/timeline-activities/rows/call/components/EventCardCallContent';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const meta: Meta<typeof EventCardCallContent> = {
  title: 'Modules/TimelineActivities/Rows/Call/EventCardCallContent',
  component: EventCardCallContent,
  decorators: [
    MemoryRouterDecorator,
    ComponentDecorator,
    IconsProviderDecorator,
  ],
};

export default meta;
type Story = StoryObj<typeof EventCardCallContent>;

export const Incoming: Story = {
  args: {
    call: {
      id: '1',
      title: 'Intro call',
      direction: 'INBOUND',
      status: 'ANSWERED',
      startedAt: '2024-05-06T10:15:00Z',
      answeredAt: '2024-05-06T10:15:05Z',
      endedAt: '2024-05-06T10:18:25Z',
      __typename: 'Call',
    },
  },
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText('Incoming call');
  },
};

export const Missed: Story = {
  args: {
    call: {
      id: '2',
      title: null,
      direction: 'INBOUND',
      status: 'NO_ANSWER',
      startedAt: '2024-05-06T10:15:00Z',
      answeredAt: null,
      endedAt: null,
      __typename: 'Call',
    },
  },
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText('Missed call');
  },
};
