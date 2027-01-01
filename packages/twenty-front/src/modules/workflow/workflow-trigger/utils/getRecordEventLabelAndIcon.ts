import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';

export const getRecordEventLabelAndIcon = (
  eventName: string,
): { label: string; icon: string } => {
  const { event } = splitWorkflowTriggerEventName(eventName);
  const databaseTriggerType = DATABASE_TRIGGER_TYPES.find(
    (triggerType) => triggerType.event === event,
  );

  if (!isDefined(databaseTriggerType)) {
    return { label: t`Record changes`, icon: 'IconAddressBook' };
  }

  return {
    label: getWorkflowStepDisplayName({
      name: databaseTriggerType.defaultLabel,
      type: databaseTriggerType.type,
    }),
    icon: databaseTriggerType.icon,
  };
};
