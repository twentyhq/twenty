import { StepLogicalOperator, type StepFilter } from 'twenty-shared/types';

import { type CoreObjectFilterField } from '@/object-core/filters/types/CoreObjectFilterField';
import { isUsableCoreObjectFilterRule } from '@/object-core/filters/utils/isUsableCoreObjectFilterRule';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export const isMatchingCoreObjectFilterSettings = ({
  filterSettings,
  filterFields,
  isMatchingRule,
}: {
  filterSettings: FilterSettings;
  filterFields: CoreObjectFilterField[];
  isMatchingRule: (stepFilter: StepFilter) => boolean;
}): boolean => {
  const usableStepFilters = (filterSettings.stepFilters ?? []).filter(
    (stepFilter) => isUsableCoreObjectFilterRule({ stepFilter, filterFields }),
  );

  if (usableStepFilters.length === 0) {
    return true;
  }

  const [rootStepFilterGroup] = filterSettings.stepFilterGroups ?? [];

  return rootStepFilterGroup?.logicalOperator === StepLogicalOperator.OR
    ? usableStepFilters.some(isMatchingRule)
    : usableStepFilters.every(isMatchingRule);
};
