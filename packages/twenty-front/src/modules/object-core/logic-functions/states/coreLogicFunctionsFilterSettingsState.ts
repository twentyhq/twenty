import { createCoreObjectFilterSettingsState } from '@/object-core/filters/utils/createCoreObjectFilterSettingsState';
import { CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS } from '@/object-core/logic-functions/constants/CoreLogicFunctionsDefaultFilterSettings';

export const CORE_LOGIC_FUNCTIONS_FILTER_INSTANCE_ID =
  'core-logic-functions-filters';

export const coreLogicFunctionsFilterSettingsState =
  createCoreObjectFilterSettingsState({
    key: 'coreLogicFunctionsFilterSettingsState',
    defaultValue: CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS,
  });
