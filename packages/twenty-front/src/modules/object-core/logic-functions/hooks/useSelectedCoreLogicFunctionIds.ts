import { useIsCoreLogicFunctionsIndexPage } from '@/object-core/logic-functions/hooks/useIsCoreLogicFunctionsIndexPage';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';
import { useSelectedCoreObjectIds } from '@/object-core/hooks/useSelectedCoreObjectIds';

export const useSelectedCoreLogicFunctionIds = () => {
  const isCoreLogicFunctionsIndexPage = useIsCoreLogicFunctionsIndexPage();
  const selectedCoreLogicFunctionIds = useSelectedCoreObjectIds({
    selectionState: coreLogicFunctionsSelectionState,
    filterSettingsState: coreLogicFunctionsFilterSettingsState,
  });

  return isCoreLogicFunctionsIndexPage ? selectedCoreLogicFunctionIds : [];
};
