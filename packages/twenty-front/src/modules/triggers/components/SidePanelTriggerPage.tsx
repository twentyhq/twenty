import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { TriggerSettingsLoader } from '@/triggers/components/TriggerSettingsLoader';
import { sidePanelTriggerIdComponentState } from '@/triggers/states/sidePanelTriggerIdComponentState';
import { sidePanelTriggerTargetIdComponentState } from '@/triggers/states/sidePanelTriggerTargetIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelTriggerPage = () => {
  const sidePanelTriggerTargetId = useAtomComponentStateValue(
    sidePanelTriggerTargetIdComponentState,
  );
  const sidePanelTriggerId = useAtomComponentStateValue(
    sidePanelTriggerIdComponentState,
  );

  if (
    !isDefined(sidePanelTriggerTargetId) ||
    !isNonEmptyString(sidePanelTriggerId)
  ) {
    return null;
  }

  return (
    <TriggerSettingsLoader
      targetId={sidePanelTriggerTargetId}
      triggerId={sidePanelTriggerId}
    />
  );
};
