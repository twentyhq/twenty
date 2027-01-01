import { TriggerAppEventFields } from '@/triggers/components/TriggerAppEventFields';
import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowStepFilterBuilder } from '@/workflow/workflow-steps/filters/components/WorkflowStepFilterBuilder';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';
import { useBuildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useBuildAppEventWorkflowTrigger';
import { isNonEmptyString } from '@sniptt/guards';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';

type WorkflowEditTriggerAppEventFormProps = {
  trigger: WorkflowAppEventTrigger;
  triggerOptions:
    | {
        readonly: true;
        onTriggerUpdate?: undefined;
      }
    | {
        readonly?: false;
        onTriggerUpdate: (trigger: WorkflowAppEventTrigger) => void;
      };
};

export const WorkflowEditTriggerAppEventForm = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerAppEventFormProps) => {
  const buildAppEventWorkflowTrigger = useBuildAppEventWorkflowTrigger();
  const { eventUniversalIdentifier, connectedAccountId } = trigger.settings;

  const handleFilterSettingsUpdate = (filterSettings: FilterSettings) => {
    if (triggerOptions.readonly) {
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
        <TriggerAppEventFields
          dropdownId="workflow-edit-trigger-app-event"
          eventUniversalIdentifier={eventUniversalIdentifier}
          savedEventLabel={trigger.name}
          connectedAccountId={connectedAccountId}
          isReadOnly={triggerOptions.readonly ?? false}
          onAppEventChange={(appEvent) =>
            triggerOptions.onTriggerUpdate?.({
              ...trigger,
              ...buildAppEventWorkflowTrigger(appEvent),
            })
          }
          onConnectedAccountIdChange={(newConnectedAccountId) =>
            triggerOptions.onTriggerUpdate?.({
              ...trigger,
              settings: {
                ...trigger.settings,
                connectedAccountId: newConnectedAccountId,
              },
            })
          }
        />
        {isNonEmptyString(eventUniversalIdentifier) && (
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
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
