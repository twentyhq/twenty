import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getCurrencyFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCurrencyFilterDisplayValue';
import { useCurrencies } from '@/ui/input/components/internal/hooks/useCurrencies';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isNonEmptyArray, parseJson } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { normalizeSearchText } from 'twenty-ui/utilities';
import { z } from 'zod';

export const EMPTY_FILTER_VALUE = '[]';

export const ObjectFilterDropdownCurrencySelect = () => {
  const { t } = useLingui();
  const [searchText, setSearchText] = useState('');

  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const currencies = useCurrencies();

  const selectedCurrencyCodes = isNonEmptyString(
    objectFilterDropdownCurrentRecordFilter?.value,
  )
    ? (z
        .array(z.string())
        .safeParse(parseJson(objectFilterDropdownCurrentRecordFilter.value))
        .data ?? [])
    : [];

  const normalizedSearchText = normalizeSearchText(searchText);

  const matchingCurrencies = currencies.filter(({ label }) =>
    normalizeSearchText(label).includes(normalizedSearchText),
  );

  const handleSelectedCurrencyCodesChange = (newCurrencyCodes: string[]) => {
    const newSelectedCurrencies = currencies.filter(({ value }) =>
      newCurrencyCodes.includes(value),
    );

    applyObjectFilterDropdownFilterValue(
      isNonEmptyArray(newSelectedCurrencies)
        ? JSON.stringify(newSelectedCurrencies.map(({ value }) => value))
        : EMPTY_FILTER_VALUE,
      getCurrencyFilterDisplayValue(
        newSelectedCurrencies.map(({ label }) => label),
      ),
    );
  };

  return (
    <>
      <Dropdown.Search
        autoFocus
        value={searchText}
        onValueChange={setSearchText}
        placeholder={t`Search currency`}
        aria-label={t`Search currency`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        <Dropdown.SelectionGroup
          multiple
          aria-label={t`Currencies`}
          value={selectedCurrencyCodes}
          onValueChange={handleSelectedCurrencyCodesChange}
        >
          {matchingCurrencies.map(({ value, label, Icon }) => (
            <Dropdown.OptionItem
              key={value}
              value={value}
              startIcon={<Icon size={16} />}
            >
              {label}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.SelectionGroup>
        {!isNonEmptyArray(matchingCurrencies) && (
          <Dropdown.Empty>{t`No results`}</Dropdown.Empty>
        )}
      </Dropdown.Section>
    </>
  );
};
