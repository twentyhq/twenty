import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { TriggerScheduleFields } from '@/triggers/components/TriggerScheduleFields';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const onTriggerScheduleChange = fn();

const meta: Meta<typeof TriggerScheduleFields> = {
  title: 'Modules/Triggers/TriggerScheduleFields',
  component: TriggerScheduleFields,
  args: {
    triggerSchedule: {
      type: 'DAYS',
      schedule: { day: 2, hour: 9, minute: 30 },
    },
    onTriggerScheduleChange,
    isReadOnly: false,
  },
  render: function Render(args) {
    const [triggerSchedule, setTriggerSchedule] = useState(
      args.triggerSchedule,
    );

    return (
      <TriggerScheduleFields
        triggerSchedule={triggerSchedule}
        onTriggerScheduleChange={(nextTriggerSchedule) => {
          setTriggerSchedule(nextTriggerSchedule);
          args.onTriggerScheduleChange(nextTriggerSchedule);
        }}
        isReadOnly={args.isReadOnly}
      />
    );
  },
  decorators: [ComponentDecorator, ToastDecorator],
  beforeEach: () => {
    onTriggerScheduleChange.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof TriggerScheduleFields>;

export const ChangeOneValue: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hourInput = await canvas.findByDisplayValue('9');

    await userEvent.clear(hourInput);
    await userEvent.type(hourInput, '7');

    await waitFor(() =>
      expect(onTriggerScheduleChange).toHaveBeenLastCalledWith({
        type: 'DAYS',
        schedule: { day: 2, hour: 7, minute: 30 },
      }),
    );
    expect(await canvas.findByText('Schedule')).toBeVisible();
  },
};

export const RejectInvalidValue: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const minuteInput = await canvas.findByDisplayValue('30');

    await userEvent.clear(minuteInput);
    await userEvent.type(minuteInput, '75');
    await userEvent.tab();

    expect(
      await canvas.findByText(
        'Invalid minute value "75". Should be integer between 0 and 59',
      ),
    ).toBeVisible();
    expect(onTriggerScheduleChange).not.toHaveBeenCalledWith(
      expect.objectContaining({
        schedule: expect.objectContaining({ minute: 75 }),
      }),
    );
    expect(canvas.queryByText('Schedule')).not.toBeInTheDocument();
  },
};

export const ChangeInterval: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('Days'));
    await userEvent.click(await screen.findByText('Minutes'));

    await waitFor(() =>
      expect(onTriggerScheduleChange).toHaveBeenCalledWith({
        type: 'MINUTES',
        schedule: { minute: 1 },
      }),
    );
    expect(await canvas.findByText('Minutes between triggers')).toBeVisible();
  },
};

export const CustomReadOnly: Story = {
  args: {
    triggerSchedule: { type: 'CUSTOM', pattern: '0 9 * * 1' },
    isReadOnly: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('0 9 * * 1')).toBeVisible();
    expect(await canvas.findByText(/Upcoming execution time/)).toBeVisible();
  },
};
