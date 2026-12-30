import { type Trigger } from '@/triggers/types/Trigger';
import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';
import { CRON_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/CronTrigger';
import { WEBHOOK_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/WebhookTrigger';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';

export const getCoreAgentTriggerTypeLabelAndIcon = ({
  settings,
}: Pick<Trigger, 'settings'>): { label: string; icon: string } => {
  if (settings.__typename === 'TriggerDatabaseEventSettings') {
    return getRecordEventLabelAndIcon(`*.${settings.action ?? '*'}`);
  }

  const { defaultLabel, type, icon } = {
    TriggerCronSettings: CRON_TRIGGER,
    TriggerAppEventSettings: APP_EVENT_TRIGGER,
    TriggerRouteSettings: WEBHOOK_TRIGGER,
  }[settings.__typename];

  return {
    label: getWorkflowStepDisplayName({ name: defaultLabel, type }),
    icon,
  };
};
