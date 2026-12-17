import { useMemo } from 'react';
import { type PhoneCountryOption } from 'twenty-ui/components/input';

import { useCountries } from '@/ui/input/components/internal/hooks/useCountries';

export const usePhoneCountryPickerCountries = (): PhoneCountryOption[] => {
  const availableCountries = useCountries();

  return useMemo(
    () =>
      availableCountries.map(
        ({ countryCode, countryName, callingCode, Flag }) => ({
          value: countryCode,
          label: countryName,
          callingCode,
          flag: <Flag />,
        }),
      ),
    [availableCountries],
  );
};
