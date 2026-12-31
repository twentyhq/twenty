import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const sharedViewIdComponentState = createAtomComponentState<
  string | null
>({
  key: 'side-panel/shared-view-id',
  defaultValue: null,
  componentInstanceContext: SidePanelPageComponentInstanceContext,
});
