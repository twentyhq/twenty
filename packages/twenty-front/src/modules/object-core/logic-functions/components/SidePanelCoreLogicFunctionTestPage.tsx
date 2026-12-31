import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { CoreLogicFunctionTestForm } from '@/object-core/logic-functions/components/CoreLogicFunctionTestForm';
import { coreLogicFunctionSidePanelLogicFunctionIdComponentState } from '@/object-core/logic-functions/states/coreLogicFunctionSidePanelLogicFunctionIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelCoreLogicFunctionTestPage = () => {
  const coreLogicFunctionSidePanelLogicFunctionId = useAtomComponentStateValue(
    coreLogicFunctionSidePanelLogicFunctionIdComponentState,
  );

  const { logicFunction } = useGetOneLogicFunction({
    id: coreLogicFunctionSidePanelLogicFunctionId ?? '',
    skip: !isNonEmptyString(coreLogicFunctionSidePanelLogicFunctionId),
  });

  if (!isDefined(logicFunction)) {
    return null;
  }

  return <CoreLogicFunctionTestForm logicFunction={logicFunction} />;
};
