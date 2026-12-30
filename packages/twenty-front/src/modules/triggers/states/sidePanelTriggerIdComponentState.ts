import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const sidePanelTriggerIdComponentState = createAtomComponentState<
  string | null
>({
  key: 'side-panel/trigger-id',
  defaultValue: null,
  componentInstanceContext: SidePanelPageComponentInstanceContext,
});
