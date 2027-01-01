import { TriggerScheduleFields } from '@/triggers/components/TriggerScheduleFields';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { type WorkflowCronTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';

type WorkflowEditTriggerCronFormProps = {
  trigger: WorkflowCronTrigger;
  triggerOptions:
    | {
        readonly: true;
        onTriggerUpdate?: undefined;
      }
    | {
        readonly?: false;
        onTriggerUpdate: (trigger: WorkflowCronTrigger) => void;
      };
};

export const WorkflowEditTriggerCronForm = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerCronFormProps) => {
  const handleTriggerScheduleChange = (triggerSchedule: TriggerSchedule) => {
    if (triggerOptions.readonly === true) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...triggerSchedule,
        outputSchema: trigger.settings.outputSchema,
      },
    });
  };

  return (
    <>
      <WorkflowStepBody>
        <TriggerScheduleFields
          triggerSchedule={trigger.settings}
          onTriggerScheduleChange={handleTriggerScheduleChange}
          isReadOnly={triggerOptions.readonly ?? false}
        />
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
