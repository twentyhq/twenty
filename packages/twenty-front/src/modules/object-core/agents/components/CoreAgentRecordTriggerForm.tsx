import { isNonEmptyString } from '@sniptt/guards';
import { type AgentDatabaseEventTrigger } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { CoreAgentTriggerConditionInput } from '@/object-core/agents/components/CoreAgentTriggerConditionInput';
import { TriggerRecordEventFields } from '@/triggers/components/TriggerRecordEventFields';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { RECORD_IS_UPDATED_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/RecordIsUpdatedTrigger';

type CoreAgentRecordTriggerFormProps = {
  trigger: AgentDatabaseEventTrigger;
  onTriggerUpdate: (trigger: AgentDatabaseEventTrigger) => void;
  isReadOnly: boolean;
};

export const CoreAgentRecordTriggerForm = ({
  trigger,
  onTriggerUpdate,
  isReadOnly,
}: CoreAgentRecordTriggerFormProps) => {
  const { objectType, event } = splitWorkflowTriggerEventName(
    trigger.settings.eventName,
  );

  const updateSettings = (
    settings: Partial<AgentDatabaseEventTrigger['settings']>,
  ) =>
    onTriggerUpdate({
      ...trigger,
      settings: { ...trigger.settings, ...settings },
    });

  return (
    <TriggerRecordEventFields
      dropdownId={`core-agent-trigger-record-type-${trigger.id}`}
      objectNameSingular={objectType}
      onObjectNameSingularChange={(nextObjectType) =>
        updateSettings({
          eventName: `${nextObjectType}.${event}`,
          updatedFields: undefined,
          condition: undefined,
        })
      }
      updatedFields={trigger.settings.updatedFields}
      onUpdatedFieldsChange={(updatedFields) =>
        updateSettings({
          updatedFields: isNonEmptyArray(updatedFields)
            ? updatedFields
            : undefined,
        })
      }
      hasUpdatedFields={event === RECORD_IS_UPDATED_TRIGGER.event}
      renderCondition={(objectMetadataItem) => (
        <CoreAgentTriggerConditionInput
          key={objectType}
          objectMetadataItem={objectMetadataItem}
          condition={trigger.settings.condition ?? ''}
          onConditionChange={(condition) =>
            updateSettings({
              condition: isNonEmptyString(condition.trim())
                ? condition
                : undefined,
            })
          }
          isReadOnly={isReadOnly}
        />
      )}
      isReadOnly={isReadOnly}
    />
  );
};
