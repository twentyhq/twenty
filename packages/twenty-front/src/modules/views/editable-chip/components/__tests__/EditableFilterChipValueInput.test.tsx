import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { ViewFilterOperand } from 'twenty-shared/types';

import { NumberFormat } from '@/localization/constants/NumberFormat';
import { workspaceMemberFormatPreferencesState } from '@/localization/states/workspaceMemberFormatPreferencesState';
import { RecordFiltersComponentInstanceContext } from '@/object-record/record-filter/states/context/RecordFiltersComponentInstanceContext';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { EditableFilterChipValueInput } from '@/views/editable-chip/components/EditableFilterChipValueInput';

const EditableFilterChipValueInputFromState = () => {
  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  return currentRecordFilters.map((recordFilter) => (
    <EditableFilterChipValueInput
      key={recordFilter.id}
      recordFilter={recordFilter}
    />
  ));
};

const setRecordFilter = ({
  type,
  value,
}: Pick<RecordFilter, 'type' | 'value'>) =>
  jotaiStore.set(
    currentRecordFiltersComponentState.atomFamily({
      instanceId: 'record-filters',
    }),
    [
      {
        id: 'record-filter',
        fieldMetadataId: 'field-metadata',
        operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
        label: 'Amount',
        type,
        value,
        displayValue: value,
      },
    ],
  );

const renderValueInput = ({
  type,
  value,
  numberFormat,
}: Pick<RecordFilter, 'type' | 'value'> & { numberFormat: NumberFormat }) => {
  jotaiStore.set(workspaceMemberFormatPreferencesState.atom, (preferences) => ({
    ...preferences,
    numberFormat,
  }));
  setRecordFilter({ type, value });

  render(
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={jotaiStore}>
        <RecordFiltersComponentInstanceContext.Provider
          value={{ instanceId: 'record-filters' }}
        >
          <EditableFilterChipValueInputFromState />
        </RecordFiltersComponentInstanceContext.Provider>
      </JotaiProvider>
    </I18nProvider>,
  );

  return screen.getByLabelText<HTMLInputElement>('Amount value');
};

describe('EditableFilterChipValueInput', () => {
  it.each([
    ['CURRENCY', '1000000', NumberFormat.COMMAS_AND_DOT, '1,000,000'],
    ['CURRENCY', '1234567.89', NumberFormat.DOTS_AND_COMMA, '1.234.567,89'],
    ['NUMBER', '1234.5', NumberFormat.DOTS_AND_COMMA, '1.234,5'],
    ['PHONES', '33612345678', NumberFormat.COMMAS_AND_DOT, '33612345678'],
    ['PHONES', '+33 6 12 34', NumberFormat.COMMAS_AND_DOT, '+33 6 12 34'],
  ] as const)(
    'shows a %s value of %s in the %s format',
    (type, value, numberFormat, expected) => {
      expect(renderValueInput({ type, value, numberFormat }).value).toBe(
        expected,
      );
    },
  );

  it('shows the raw number while editing and formats it again after', async () => {
    const user = userEvent.setup();
    const input = renderValueInput({
      type: 'CURRENCY',
      value: '1000000',
      numberFormat: NumberFormat.COMMAS_AND_DOT,
    });

    await user.click(input);
    expect(input.value).toBe('1000000');

    await user.tab();
    expect(input.value).toBe('1,000,000');
  });

  it('edits the decimals with the sign of the user number format', async () => {
    const user = userEvent.setup();
    const input = renderValueInput({
      type: 'CURRENCY',
      value: '1000000.5',
      numberFormat: NumberFormat.SPACES_AND_COMMA,
    });

    await user.click(input);
    expect(input.value).toBe('1000000,5');

    await user.clear(input);
    await user.type(input, '12,75x');
    expect(input.value).toBe('12,75');
  });

  it('keeps the separators as typed while editing', async () => {
    const user = userEvent.setup();
    const input = renderValueInput({
      type: 'CURRENCY',
      value: '',
      numberFormat: NumberFormat.DOTS_AND_COMMA,
    });

    await user.type(input, '1.234,5');
    expect(input.value).toBe('1.234,5');
  });

  it.each([
    ['', ''],
    ['500000.5', '500000,5'],
  ])(
    'shows a number reset to "%s" while it is still focused',
    async (resetValue, expected) => {
      const user = userEvent.setup();
      const input = renderValueInput({
        type: 'CURRENCY',
        value: '',
        numberFormat: NumberFormat.DOTS_AND_COMMA,
      });

      await user.type(input, '1000000');
      act(() => setRecordFilter({ type: 'CURRENCY', value: resetValue }));

      expect(input).toHaveFocus();
      expect(input.value).toBe(expected);
    },
  );

  it('owns the page hotkeys while it is focused', async () => {
    const user = userEvent.setup();
    const handleDocumentKeyDown = jest.fn();
    const input = renderValueInput({
      type: 'TEXT',
      value: 'acme',
      numberFormat: NumberFormat.COMMAS_AND_DOT,
    });

    document.addEventListener('keydown', handleDocumentKeyDown);

    await user.click(input);
    expect(jotaiStore.get(currentFocusIdSelector.atom)).toBe(input.id);

    await user.keyboard('{Enter}');
    expect(input).not.toHaveFocus();
    expect(handleDocumentKeyDown).not.toHaveBeenCalled();
    expect(jotaiStore.get(currentFocusIdSelector.atom)).not.toBe(input.id);

    document.removeEventListener('keydown', handleDocumentKeyDown);
  });
});
