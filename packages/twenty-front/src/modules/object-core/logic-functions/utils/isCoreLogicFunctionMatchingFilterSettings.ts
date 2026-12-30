import { isMatchingCoreObjectFilterSettings } from '@/object-core/filters/utils/isMatchingCoreObjectFilterSettings';
import { isMatchingCoreObjectMultiSelectFilterRule } from '@/object-core/filters/utils/isMatchingCoreObjectMultiSelectFilterRule';
import { isMatchingCoreObjectTextFilterRule } from '@/object-core/filters/utils/isMatchingCoreObjectTextFilterRule';
import { CORE_LOGIC_FUNCTION_FILTER_FIELDS } from '@/object-core/logic-functions/constants/CoreLogicFunctionFilterFields';
import { type CoreLogicFunctionTriggerFields } from '@/object-core/logic-functions/types/CoreLogicFunctionTriggerFields';
import { getCoreLogicFunctionTriggers } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTriggers';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export const isCoreLogicFunctionMatchingFilterSettings = ({
  logicFunction,
  filterSettings,
}: {
  logicFunction: CoreLogicFunctionTriggerFields & { name: string };
  filterSettings: FilterSettings;
}): boolean =>
  isMatchingCoreObjectFilterSettings({
    filterSettings,
    filterFields: CORE_LOGIC_FUNCTION_FILTER_FIELDS,
    isMatchingRule: (stepFilter) =>
      stepFilter.stepOutputKey === 'TRIGGERS'
        ? isMatchingCoreObjectMultiSelectFilterRule({
            values: getCoreLogicFunctionTriggers(logicFunction),
            stepFilter,
          })
        : isMatchingCoreObjectTextFilterRule({
            text: logicFunction.name,
            stepFilter,
          }),
  });
