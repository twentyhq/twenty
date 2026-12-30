import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const sidePanelTriggerTargetIdComponentState =
  createAtomComponentState<TriggerTargetId | null>({
    key: 'side-panel/trigger-target-id',
    defaultValue: null,
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
