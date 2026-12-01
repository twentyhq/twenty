import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { type AgentTrigger } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { CORE_AGENT_ADDITIONAL_RECORD_TRIGGER_EVENTS } from '@/object-core/agents/constants/CoreAgentAdditionalRecordTriggerEvents';
import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';
import { CRON_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/CronTrigger';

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

  const { event } = splitWorkflowTriggerEventName(trigger.settings.eventName);
  const databaseTriggerType = DATABASE_TRIGGER_TYPES.find(
    (triggerType) => triggerType.event === event,
  );

  if (isDefined(databaseTriggerType)) {
    return {
      label: getWorkflowStepDisplayName({
        name: databaseTriggerType.defaultLabel,
        type: databaseTriggerType.type,
      }),
      icon: databaseTriggerType.icon,
    };
  }

  const additionalRecordTriggerEvent =
    CORE_AGENT_ADDITIONAL_RECORD_TRIGGER_EVENTS.find(
      (recordTriggerEvent) => recordTriggerEvent.event === event,
    );

  if (isDefined(additionalRecordTriggerEvent)) {
    return {
      label: i18n._(additionalRecordTriggerEvent.label),
      icon: additionalRecordTriggerEvent.icon,
    };
  }

  return { label: t`Record changes`, icon: 'IconAddressBook' };
};
