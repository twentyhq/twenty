import { type Trigger } from '@/triggers/types/Trigger';
import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { OTHER_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/OtherTriggerTypes';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';

export const getTriggerTypeLabelAndIcon = ({
  settings,
}: Pick<Trigger, 'settings'>): { label: string; icon: string } => {
  if (settings.__typename === 'TriggerDatabaseEventSettings') {
    return getRecordEventLabelAndIcon(`*.${settings.action ?? '*'}`);
  }

  const { defaultLabel, type, icon } = {
    TriggerCronSettings: OTHER_TRIGGER_TYPES.CRON,
    TriggerAppEventSettings: OTHER_TRIGGER_TYPES.APP_EVENT,
    TriggerRouteSettings: OTHER_TRIGGER_TYPES.WEBHOOK,
  }[settings.__typename];

  return {
    label: getWorkflowStepDisplayName({ name: defaultLabel, type }),
    icon,
  };
};
