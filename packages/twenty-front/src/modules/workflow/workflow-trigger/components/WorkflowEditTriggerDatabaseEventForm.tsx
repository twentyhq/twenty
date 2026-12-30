import { TriggerRecordEventFields } from '@/triggers/components/TriggerRecordEventFields';
import { type WorkflowDatabaseEventTrigger } from '@/workflow/types/Workflow';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowStepFilterBuilder } from '@/workflow/workflow-steps/filters/components/WorkflowStepFilterBuilder';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';

type WorkflowEditTriggerDatabaseEventFormProps = {
  trigger: WorkflowDatabaseEventTrigger;
  triggerOptions:
    | {
        readonly: true;
        onTriggerUpdate?: undefined;
      }
    | {
        readonly?: false;
        onTriggerUpdate: (trigger: WorkflowDatabaseEventTrigger) => void;
      };
};

export const WorkflowEditTriggerDatabaseEventForm = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerDatabaseEventFormProps) => {
  const triggerEvent = splitWorkflowTriggerEventName(
    trigger.settings.eventName,
  );
  const isUpdateEvent = triggerEvent.event === 'updated';
  const isUpsertEvent = triggerEvent.event === 'upserted';
  const isFieldFilteringSupported = isUpdateEvent || isUpsertEvent;

  const handleObjectNameSingularChange = (objectNameSingular: string) => {
    if (triggerOptions.readonly === true) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...trigger.settings,
        eventName: `${objectNameSingular}.${triggerEvent.event}`,
      },
    });
  };

  const handleUpdatedFieldsChange = (fields: string[] | null) => {
    if (triggerOptions.readonly === true) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...trigger.settings,
        fields,
      },
    });
  };

  const handleFilterSettingsUpdate = (filterSettings: FilterSettings) => {
    if (triggerOptions.readonly === true) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...trigger.settings,
        filter: {
          stepFilterGroups: filterSettings.stepFilterGroups ?? [],
          stepFilters: filterSettings.stepFilters ?? [],
        },
      },
    });
  };

  return (
    <>
      <WorkflowStepBody>
        <TriggerRecordEventFields
          dropdownId="workflow-edit-trigger-record-type"
          objectNameSingular={triggerEvent.objectType}
          onObjectNameSingularChange={handleObjectNameSingularChange}
          updatedFields={trigger.settings.fields}
          onUpdatedFieldsChange={handleUpdatedFieldsChange}
          hasUpdatedFields={isFieldFilteringSupported}
          renderCondition={() => (
            <WorkflowStepFilterBuilder
              instanceId={TRIGGER_STEP_ID}
              defaultValue={
                trigger.settings.filter ?? {
                  stepFilterGroups: [],
                  stepFilters: [],
                }
              }
              readonly={triggerOptions.readonly ?? false}
              onFilterSettingsUpdate={handleFilterSettingsUpdate}
            />
          )}
          isReadOnly={triggerOptions.readonly ?? false}
        />
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
