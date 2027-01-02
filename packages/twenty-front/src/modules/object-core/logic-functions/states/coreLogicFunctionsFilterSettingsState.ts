import { createCoreObjectFilterSettingsState } from '@/object-core/filters/utils/createCoreObjectFilterSettingsState';
import { CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS } from '@/object-core/logic-functions/constants/CoreLogicFunctionsDefaultFilterSettings';

export const coreLogicFunctionsFilterSettingsState =
  createCoreObjectFilterSettingsState({
    key: 'coreLogicFunctionsFilterSettingsState',
    defaultValue: CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS,
  });
