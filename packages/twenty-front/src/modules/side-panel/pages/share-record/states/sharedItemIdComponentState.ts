import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const sharedItemIdComponentState = createAtomComponentState<
  string | null
>({
  key: 'side-panel/shared-item-id',
  defaultValue: null,
  componentInstanceContext: SidePanelPageComponentInstanceContext,
});
