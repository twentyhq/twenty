import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { TriggerCronSpreadField } from '@/triggers/components/TriggerCronSpreadField';

const onSpreadMsChange = fn();

const meta: Meta<typeof TriggerCronSpreadField> = {
  title: 'Modules/Triggers/TriggerCronSpreadField',
  component: TriggerCronSpreadField,
  args: { spreadMs: 300_000, onSpreadMsChange, isReadOnly: false },
  decorators: [ComponentDecorator],
  beforeEach: () => {
    onSpreadMsChange.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof TriggerCronSpreadField>;

export const ChangeSpread: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const minutesInput = await canvas.findByDisplayValue('5');

    await userEvent.clear(minutesInput);
    await userEvent.type(minutesInput, '30');

    expect(onSpreadMsChange).toHaveBeenLastCalledWith(1_800_000);
  },
};

export const RejectOutOfBounds: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const minutesInput = await canvas.findByDisplayValue('5');

    await userEvent.clear(minutesInput);
    await userEvent.type(minutesInput, '1');
    await userEvent.tab();

    expect(
      await canvas.findByText('Enter between 2 and 1440 minutes'),
    ).toBeVisible();
    expect(onSpreadMsChange).not.toHaveBeenCalledWith(60_000);
  },
};
