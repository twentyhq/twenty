import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';

import { evaluateStepFilters } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/evaluate-step-filters.util';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';

export const isTriggerPayloadMatchingFilter = ({
  filter,
  payload,
}: {
  filter: TriggerFilterSettings | undefined;
  payload: unknown;
}): boolean => {
  if (!isDefined(filter) || !isNonEmptyArray(filter.stepFilters)) {
    return true;
  }

  return evaluateStepFilters({
    stepFilters: filter.stepFilters,
    stepFilterGroups: filter.stepFilterGroups,
    context: { [TRIGGER_STEP_ID]: payload },
  });
};
