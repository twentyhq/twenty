import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';

import { FormDateFieldInput } from '@/object-record/record-field/ui/form-types/components/FormDateFieldInput';

jest.mock('@/ui/input/components/internal/date/components/DatePicker', () => ({
  DatePicker: ({ plainDateString }: { plainDateString: string | null }) => (
    <div role="dialog">{plainDateString ?? 'No date'}</div>
  ),
}));

it.each([
  [undefined, 'No date'],
  ['', 'No date'],
  ['null', 'No date'],
  ['2024-06-15', '2024-06-15'],
  ['2024-06-15T12:00:00.000Z', '2024-06-15'],
])('opens the picker for the stored value %s', async (value, pickerDate) => {
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <FormDateFieldInput defaultValue={value} onChange={jest.fn()} />
      </Provider>
    </I18nProvider>,
  );

  await userEvent.setup().click(screen.getByRole('textbox'));

  expect(screen.getByRole('dialog')).toHaveTextContent(pickerDate);
});
