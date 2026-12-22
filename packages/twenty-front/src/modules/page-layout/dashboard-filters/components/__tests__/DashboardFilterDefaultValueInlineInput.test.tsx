import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { useState } from 'react';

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

describe('DashboardFilterDefaultValueInlineInput', () => {
  it.each([
    [NumberFormat.COMMAS_AND_DOT, '1,000,000', '1000000', '1,000,000'],
    [NumberFormat.DOTS_AND_COMMA, '1.000,5', '1000.5', '1.000,5'],
  ])(
    'reads a number typed in the %s format',
    async (numberFormat, text, expectedValue, expectedText) => {
      const user = userEvent.setup();

      jotaiStore.set(
        workspaceMemberFormatPreferencesState.atom,
        (preferences) => ({ ...preferences, numberFormat }),
      );
      render(
        <I18nProvider i18n={i18n}>
          <JotaiProvider store={jotaiStore}>
            <AmountDefaultValue />
          </JotaiProvider>
        </I18nProvider>,
      );

      await user.type(screen.getByLabelText('Amount value'), text);
      expect(screen.getByRole('status')).toHaveTextContent(expectedValue);

      await user.tab();
      expect(screen.getByLabelText('Amount value')).toHaveDisplayValue(
        expectedText,
      );
    },
  );
});
