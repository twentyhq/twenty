import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { EventCardCallContent } from '@/activities/timeline-activities/rows/call/components/EventCardCallContent';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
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
      callParticipants: [
        {
          id: '1',
          role: 'FROM',
          handle: '+15551234567',
          displayName: null,
          personId: null,
          workspaceMemberId: null,
          person: null,
          workspaceMember: null,
        },
        {
          id: '2',
          role: 'TO',
          handle: '+15550001111',
          displayName: 'Charles Test',
          personId: null,
          workspaceMemberId: mockedWorkspaceMemberData.id,
          person: null,
          workspaceMember: mockedWorkspaceMemberData,
        },
      ],
      __typename: 'Call',
    },
    statusColor: 'green',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Incoming call');
    await canvas.findByText(/\+15551234567/);
    expect(canvas.queryByText(/\+15550001111/)).toBeNull();

    await userEvent.tab();
    expect(
      canvas.getByRole('button', { name: /incoming call/i }),
    ).toHaveFocus();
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
      callParticipants: [],
      __typename: 'Call',
    },
    statusColor: 'orange',
  },
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText('Missed call');
  },
};
