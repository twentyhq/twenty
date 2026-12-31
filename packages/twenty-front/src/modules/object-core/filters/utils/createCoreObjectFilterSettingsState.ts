import { isDefined } from 'twenty-shared/utils';

import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export const createCoreObjectFilterSettingsState = ({
  key,
  defaultValue,
}: {
  key: string;
  defaultValue: FilterSettings;
}) =>
  createAtomState<FilterSettings>({
    key,
    defaultValue,
    useLocalStorage: true,
    localStorageOptions: { getOnInit: true },
    validateInitFn: (filterSettings) =>
      typeof filterSettings === 'object' &&
      isDefined(filterSettings) &&
      (!('stepFilters' in filterSettings) ||
        Array.isArray(filterSettings.stepFilters)) &&
      (!('stepFilterGroups' in filterSettings) ||
        Array.isArray(filterSettings.stepFilterGroups)),
  });
