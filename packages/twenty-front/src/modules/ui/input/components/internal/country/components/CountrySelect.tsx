import { type Ref, useContext, useMemo } from 'react';
import { Key } from 'ts-key-enum';

import { SELECT_COUNTRY_DROPDOWN_ID } from '@/ui/input/components/internal/country/constants/SelectCountryDropdownId';
import { getCountrySelectCountryName } from '@/ui/input/components/internal/country/utils/getCountrySelectCountryName';
import { getCountrySelectValue } from '@/ui/input/components/internal/country/utils/getCountrySelectValue';
import { useCountries } from '@/ui/input/components/internal/hooks/useCountries';
import { DropdownCleanupEffect } from '@/ui/layout/dropdown/components/DropdownCleanupEffect';
import { DropdownClickOutsideListenerExclusion } from '@/ui/layout/dropdown/components/DropdownClickOutsideListenerExclusion';
import { useHandleDropdownOpenChange } from '@/ui/layout/dropdown/hooks/useHandleDropdownOpenChange';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { ParentClickOutsideIdContext } from '@/ui/utilities/pointer-event/contexts/ParentClickOutsideIdContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isDefined } from 'twenty-shared/utils';
import {
  type CountryChoice,
  CountrySelect as SharedCountrySelect,
} from 'twenty-ui/components/input';
import { useLingui } from '@lingui/react/macro';

type CountrySelectProps = {
  label: string;
  selectedCountryName: string;
  onChange: (countryName: string) => void;
  dropdownId?: string;
  ref?: Ref<HTMLButtonElement>;
  onFocus?: () => void;
};

export const CountrySelect = ({
  label,
  selectedCountryName,
  onChange,
  dropdownId = SELECT_COUNTRY_DROPDOWN_ID,
  ref,
  onFocus,
}: CountrySelectProps) => {
  const { t } = useLingui();
  const countries = useCountries();
  const parentClickOutsideId = useContext(ParentClickOutsideIdContext);
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );
  const { handleDropdownOpenChange } = useHandleDropdownOpenChange({
    dropdownId,
  });

  const countryChoices = useMemo<CountryChoice[]>(
    () =>
      countries.map(({ countryCode, countryName, Flag }) => ({
        value: countryCode,
        label: countryName,
        flag: <Flag width="100%" height="100%" />,
      })),
    [countries],
  );
  const selectedCountryValue = getCountrySelectValue({
    countries,
    countryName: selectedCountryName,
  });

  const handleValueChange = (countryCode: string | null) => {
    const countryName = getCountrySelectCountryName({ countries, countryCode });

    if (!isDefined(countryName)) {
      return;
    }

    onChange(countryName);
  };

  return (
    <>
      <DropdownCleanupEffect dropdownId={dropdownId} />
      <SharedCountrySelect
        ref={ref}
        onFocus={onFocus}
        countries={countryChoices}
        value={selectedCountryValue}
        onValueChange={handleValueChange}
        label={label}
        searchLabel={t`Search`}
        noCountryLabel={t`No country`}
        noResultsLabel={t`No results`}
        open={isDropdownOpen}
        onOpenChange={handleDropdownOpenChange}
        onKeyDown={(event) => {
          if (event.key === Key.Enter) {
            event.stopPropagation();
          }
        }}
        popupProps={{
          render: (popupProps) => (
            <div
              // oxlint-disable-next-line react/jsx-props-no-spreading
              {...popupProps}
              data-click-outside-id={parentClickOutsideId}
            >
              <DropdownClickOutsideListenerExclusion>
                {popupProps.children}
              </DropdownClickOutsideListenerExclusion>
            </div>
          ),
        }}
      />
    </>
  );
};
