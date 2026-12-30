import { CoreAgentCronTriggerForm } from '@/object-core/agents/components/CoreAgentCronTriggerForm';
import { CoreAgentRecordTriggerForm } from '@/object-core/agents/components/CoreAgentRecordTriggerForm';
import { TriggerAppEventFields } from '@/triggers/components/TriggerAppEventFields';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';

type CoreAgentTriggerFormProps = {
  triggerId: string;
  settings: TriggerSettings;
  isReadOnly: boolean;
  onSettingsChange: (nextSettings: TriggerSettings) => void;
};

export const CoreAgentTriggerForm = ({
  triggerId,
  settings,
  isReadOnly,
  onSettingsChange,
}: CoreAgentTriggerFormProps) => (
  <WorkflowStepBody>
    {settings.__typename === 'TriggerCronSettings' && (
      <CoreAgentCronTriggerForm
        settings={settings}
        isReadOnly={isReadOnly}
        onSettingsChange={onSettingsChange}
      />
    )}
    {settings.__typename === 'TriggerAppEventSettings' && (
      <TriggerAppEventFields
        dropdownId={`core-agent-trigger-app-event-${triggerId}`}
        eventUniversalIdentifier={settings.eventUniversalIdentifier}
        savedEventLabel={APP_EVENT_TRIGGER.defaultLabel}
        isReadOnly
      />
    )}
    {settings.__typename === 'TriggerDatabaseEventSettings' && (
      <CoreAgentRecordTriggerForm
        triggerId={triggerId}
        settings={settings}
        isReadOnly={isReadOnly}
        onSettingsChange={onSettingsChange}
      />
    )}
  </WorkflowStepBody>
);
