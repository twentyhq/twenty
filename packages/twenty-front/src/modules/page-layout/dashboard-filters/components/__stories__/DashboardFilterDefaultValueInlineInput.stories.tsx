import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { NumberFormat } from '@/localization/constants/NumberFormat';
import { workspaceMemberFormatPreferencesState } from '@/localization/states/workspaceMemberFormatPreferencesState';
import { DashboardFilterDefaultValueInlineInput } from '@/page-layout/dashboard-filters/components/DashboardFilterDefaultValueInlineInput';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const AmountDefaultValue = () => {
  const [value, setValue] = useState('');

  return (
    <>
      <DashboardFilterDefaultValueInlineInput
        id="amount"
        type="number"
        label="Amount"
        value={value}
        onValueChange={setValue}
      />
      <output>{value}</output>
    </>
  );
};

const setNumberFormat = (numberFormat: NumberFormat) => {
  const previousPreferences = jotaiStore.get(
    workspaceMemberFormatPreferencesState.atom,
  );

  jotaiStore.set(workspaceMemberFormatPreferencesState.atom, {
    ...previousPreferences,
    numberFormat,
  });

  return () =>
    jotaiStore.set(
      workspaceMemberFormatPreferencesState.atom,
      previousPreferences,
    );
};

const meta: Meta<typeof AmountDefaultValue> = {
  title:
    'Modules/PageLayout/DashboardFilters/DashboardFilterDefaultValueInlineInput',
  component: AmountDefaultValue,
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ReadsThousandsSeparators: Story = {
  beforeEach: () => setNumberFormat(NumberFormat.COMMAS_AND_DOT),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByLabelText('Amount value');

    await userEvent.type(input, '1,000,000');
    expect(canvas.getByRole('status')).toHaveTextContent('1000000');

    await userEvent.tab();
    expect(input).toHaveValue('1,000,000');
  },
};

export const ReadsDecimalComma: Story = {
  beforeEach: () => setNumberFormat(NumberFormat.DOTS_AND_COMMA),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByLabelText('Amount value');

    await userEvent.type(input, '1.000,5');
    expect(canvas.getByRole('status')).toHaveTextContent('1000.5');

    await userEvent.tab();
    expect(input).toHaveValue('1.000,5');
  },
};
