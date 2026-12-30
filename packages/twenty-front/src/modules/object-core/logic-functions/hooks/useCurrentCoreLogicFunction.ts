import { matchPath, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCurrentCoreLogicFunction = () => {
  const location = useLocation();
  const logicFunctions = useAtomStateValue(logicFunctionsSelector);
  const logicFunctionId = matchPath(
    AppPath.LogicFunctionShowPage,
    location.pathname,
  )?.params.logicFunctionId;

  return logicFunctions.find(({ id }) => id === logicFunctionId);
};
