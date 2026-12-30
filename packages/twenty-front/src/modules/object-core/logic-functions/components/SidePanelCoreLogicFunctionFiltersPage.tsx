import { SidePanelCoreObjectFiltersPage } from '@/object-core/filters/components/SidePanelCoreObjectFiltersPage';
import { CORE_LOGIC_FUNCTION_FILTER_FIELDS } from '@/object-core/logic-functions/constants/CoreLogicFunctionFilterFields';
import {
  CORE_LOGIC_FUNCTIONS_FILTER_INSTANCE_ID,
  coreLogicFunctionsFilterSettingsState,
} from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';

export const SidePanelCoreLogicFunctionFiltersPage = () => (
  <SidePanelCoreObjectFiltersPage
    instanceId={CORE_LOGIC_FUNCTIONS_FILTER_INSTANCE_ID}
    filterFields={CORE_LOGIC_FUNCTION_FILTER_FIELDS}
    filterSettingsState={coreLogicFunctionsFilterSettingsState}
  />
);
