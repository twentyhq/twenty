import { SidePanelPages } from 'twenty-shared/types';

import { type CoreObjectFilters } from '@/object-core/filters/types/CoreObjectFilters';
import { CORE_LOGIC_FUNCTION_FILTER_FIELDS } from '@/object-core/logic-functions/constants/CoreLogicFunctionFilterFields';
import { CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS } from '@/object-core/logic-functions/constants/CoreLogicFunctionsDefaultFilterSettings';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';

export const CORE_LOGIC_FUNCTION_FILTERS: CoreObjectFilters = {
  instanceId: 'core-logic-functions-filters',
  filterFields: CORE_LOGIC_FUNCTION_FILTER_FIELDS,
  filterSettingsState: coreLogicFunctionsFilterSettingsState,
  defaultFilterSettings: CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS,
  sidePanelPage: SidePanelPages.LogicFunctionCoreFilters,
};
