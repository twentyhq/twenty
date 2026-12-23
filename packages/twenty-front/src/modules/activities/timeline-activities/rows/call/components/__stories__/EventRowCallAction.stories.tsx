import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { EventRowCallAction } from '@/activities/timeline-activities/rows/call/components/EventRowCallAction';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const CALL_ID = 'call-id';

const withCallInStore =
  (call: { direction: string | null; status: string | null }): Decorator =>
  (Story) => {
    jotaiStore.set(recordStoreFamilyState.atomFamily(CALL_ID), {
      id: CALL_ID,
      __typename: 'Call',
      ...call,
    });

    return <Story />;
  };

const meta: Meta<typeof EventRowCallAction> = {
  title: 'Modules/TimelineActivities/Rows/Call/EventRowCallAction',
  component: EventRowCallAction,
  decorators: [ComponentDecorator],
  args: { linkedRecordId: CALL_ID },
};

export default meta;
type Story = StoryObj<typeof EventRowCallAction>;

export const Incoming: Story = {
  args: { linkedRecordName: 'Renewal check-in' },
  decorators: [withCallInStore({ direction: 'INBOUND', status: 'ANSWERED' })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('had an incoming call');
    await canvas.findByText('Renewal check-in');
  },
};

export const MissedWithoutTitle: Story = {
  args: { linkedRecordName: undefined },
  decorators: [withCallInStore({ direction: 'INBOUND', status: 'NO_ANSWER' })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('missed a call');
    expect(canvas.queryByText('Renewal check-in')).toBeNull();
  },
};
