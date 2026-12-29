import { type AgentTrigger } from 'twenty-shared/application';

import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';
import { CRON_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/CronTrigger';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';

export const getCoreAgentTriggerTypeLabelAndIcon = (
  trigger: AgentTrigger,
): { label: string; icon: string } => {
  if (trigger.type === 'CRON') {
    return {
      label: getWorkflowStepDisplayName({
        name: CRON_TRIGGER.defaultLabel,
        type: CRON_TRIGGER.type,
      }),
      icon: CRON_TRIGGER.icon,
    };
  }

  if (trigger.type === 'APP_EVENT') {
    return {
      label: getWorkflowStepDisplayName({
        name: APP_EVENT_TRIGGER.defaultLabel,
        type: APP_EVENT_TRIGGER.type,
      }),
      icon: APP_EVENT_TRIGGER.icon,
    };
  }

  return getRecordEventLabelAndIcon(trigger.settings.eventName);
};
