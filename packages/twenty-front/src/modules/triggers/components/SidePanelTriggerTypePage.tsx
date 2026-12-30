import { isDefined } from 'twenty-shared/utils';

import { TriggerTypeList } from '@/triggers/components/TriggerTypeList';
import { sidePanelTriggerTargetIdComponentState } from '@/triggers/states/sidePanelTriggerTargetIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelTriggerTypePage = () => {
  const sidePanelTriggerTargetId = useAtomComponentStateValue(
    sidePanelTriggerTargetIdComponentState,
  );

  return isDefined(sidePanelTriggerTargetId) ? (
    <TriggerTypeList targetId={sidePanelTriggerTargetId} />
  ) : null;
};
