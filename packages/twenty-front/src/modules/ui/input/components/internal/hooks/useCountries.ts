import { useMemo } from 'react';

import { buildCountries } from '@/ui/input/components/internal/country/utils/buildCountries';

export const useCountries = () => useMemo(buildCountries, []);
