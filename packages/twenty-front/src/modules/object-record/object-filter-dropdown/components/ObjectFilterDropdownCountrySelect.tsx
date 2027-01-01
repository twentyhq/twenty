import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getCountryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCountryFilterDisplayValue';
import { useCountries } from '@/ui/input/components/internal/hooks/useCountries';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isNonEmptyArray, parseJson } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { normalizeSearchText } from 'twenty-ui/utilities';
import { z } from 'zod';

export const EMPTY_FILTER_VALUE = '[]';

export const ObjectFilterDropdownCountrySelect = () => {
  const { t } = useLingui();
  const [searchText, setSearchText] = useState('');

  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const countries = useCountries();

  const selectedCountryNames = isNonEmptyString(
    objectFilterDropdownCurrentRecordFilter?.value,
  )
    ? (z
        .array(z.string())
        .safeParse(parseJson(objectFilterDropdownCurrentRecordFilter.value))
        .data ?? [])
    : [];

  const normalizedSearchText = normalizeSearchText(searchText);

  const matchingCountries = countries.filter(({ countryName }) =>
    normalizeSearchText(countryName).includes(normalizedSearchText),
  );

  const handleSelectedCountryNamesChange = (newCountryNames: string[]) => {
    const newSelectedCountryNames = countries
      .map(({ countryName }) => countryName)
      .filter((countryName) => newCountryNames.includes(countryName));

    applyObjectFilterDropdownFilterValue(
      isNonEmptyArray(newSelectedCountryNames)
        ? JSON.stringify(newSelectedCountryNames)
        : EMPTY_FILTER_VALUE,
      getCountryFilterDisplayValue(newSelectedCountryNames),
    );
  };

  return (
    <>
      <Dropdown.Search
        autoFocus
        value={searchText}
        onValueChange={setSearchText}
        placeholder={t`Search country`}
        aria-label={t`Search country`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        <Dropdown.SelectionGroup
          multiple
          aria-label={t`Countries`}
          value={selectedCountryNames}
          onValueChange={handleSelectedCountryNamesChange}
        >
          {matchingCountries.map(({ countryCode, countryName, Flag }) => (
            <Dropdown.OptionItem
              key={countryCode}
              value={countryName}
              startIcon={<Flag width={20} />}
            >
              {countryName}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.SelectionGroup>
        {!isNonEmptyArray(matchingCountries) && (
          <Dropdown.Empty>{t`No results`}</Dropdown.Empty>
        )}
      </Dropdown.Section>
    </>
  );
};
