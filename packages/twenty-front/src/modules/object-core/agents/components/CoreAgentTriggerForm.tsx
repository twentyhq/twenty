import { type AgentTrigger } from 'twenty-shared/application';

import { CoreAgentCronTriggerForm } from '@/object-core/agents/components/CoreAgentCronTriggerForm';
import { CoreAgentRecordTriggerForm } from '@/object-core/agents/components/CoreAgentRecordTriggerForm';
import { TriggerAppEventFields } from '@/triggers/components/TriggerAppEventFields';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';

type CoreAgentTriggerFormProps = {
  trigger: AgentTrigger;
  isReadOnly: boolean;
  onTriggerChange: (nextTrigger: AgentTrigger) => void;
};

export const CoreAgentTriggerForm = ({
  trigger,
  isReadOnly,
  onTriggerChange,
}: CoreAgentTriggerFormProps) => (
  <WorkflowStepBody>
    {trigger.type === 'CRON' && (
      <CoreAgentCronTriggerForm
        trigger={trigger}
        isReadOnly={isReadOnly}
        onTriggerUpdate={onTriggerChange}
      />
    )}
    {trigger.type === 'APP_EVENT' && (
      <TriggerAppEventFields
        dropdownId={`core-agent-trigger-app-event-${trigger.id}`}
        eventUniversalIdentifier={trigger.settings.eventUniversalIdentifier}
        savedEventLabel={APP_EVENT_TRIGGER.defaultLabel}
        isReadOnly
      />
    )}
    {trigger.type === 'DATABASE_EVENT' && (
      <CoreAgentRecordTriggerForm
        trigger={trigger}
        isReadOnly={isReadOnly}
        onTriggerUpdate={onTriggerChange}
      />
    )}
  </WorkflowStepBody>
);
