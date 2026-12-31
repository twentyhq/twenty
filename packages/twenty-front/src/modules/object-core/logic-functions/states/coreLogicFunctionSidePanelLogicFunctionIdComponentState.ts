import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const coreLogicFunctionSidePanelLogicFunctionIdComponentState =
  createAtomComponentState<string | null>({
    key: 'side-panel/core-logic-function-id',
    defaultValue: null,
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
