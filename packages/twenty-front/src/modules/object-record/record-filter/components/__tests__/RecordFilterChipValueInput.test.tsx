import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';

import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { RecordFilterChipValueInput } from '@/object-record/record-filter/components/RecordFilterChipValueInput';

const SAVED_VALUE = '10';

const ResettableNumberChip = () => {
  const [value, setValue] = useState(SAVED_VALUE);

  return (
    <I18nProvider i18n={i18n}>
      <RecordFilterChip
        fieldLabel="Amount"
        operand={RecordFilterOperand.IS}
        valueLabel=""
        onReset={() => setValue(SAVED_VALUE)}
        valueInput={
          <RecordFilterChipValueInput
            id="amount-value"
            type="number"
            label="Amount"
            value={value}
            onValueChange={setValue}
          />
        }
      />
      <output>{value}</output>
    </I18nProvider>
  );
};

describe('RecordFilterChipValueInput', () => {
  it('shows the saved number when the filter is reset while typing', async () => {
    render(<ResettableNumberChip />);

    const input = screen.getByRole('textbox', { name: 'Amount value' });

    await userEvent.clear(input);
    await userEvent.type(input, '55');
    await userEvent.click(
      screen.getByRole('button', { name: 'Reset Amount filter' }),
    );

    expect(input).toHaveValue(SAVED_VALUE);
  });

  it('keeps the text being typed while it is not a complete number', async () => {
    render(<ResettableNumberChip />);

    const input = screen.getByRole('textbox', { name: 'Amount value' });

    await userEvent.clear(input);
    await userEvent.type(input, '-');
    expect(input).toHaveValue('-');

    await userEvent.type(input, '1.');
    expect(input).toHaveValue('-1.');
    expect(screen.getByRole('status')).toHaveTextContent('-1');

    await userEvent.type(input, '50');
    expect(input).toHaveValue('-1.50');
    expect(screen.getByRole('status')).toHaveTextContent('-1.50');
  });
});
