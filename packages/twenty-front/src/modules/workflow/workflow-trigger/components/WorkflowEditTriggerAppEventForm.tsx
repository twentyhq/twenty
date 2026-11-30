import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { useAppEventsForWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useAppEventsForWorkflowTrigger';
import { buildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/utils/buildAppEventWorkflowTrigger';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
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
  const { t } = useLingui();
  const appEvents = useAppEventsForWorkflowTrigger();

  const handleEventChange = (eventUniversalIdentifier: string) => {
    const appEvent = appEvents.find(
      (event) => event.universalIdentifier === eventUniversalIdentifier,
    );

    if (triggerOptions.readonly === true || !isDefined(appEvent)) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      ...buildAppEventWorkflowTrigger(appEvent),
    });
  };

  return (
    <>
      <WorkflowStepBody>
        <Select
          dropdownId="workflow-edit-trigger-app-event"
          label={t`Event`}
          fullWidth
          disabled={triggerOptions.readonly === true}
          value={trigger.settings.eventUniversalIdentifier}
          emptyOption={{ label: t`Select an event`, value: '' }}
          options={appEvents.map((appEvent) => ({
            label: appEvent.label,
            value: appEvent.universalIdentifier,
          }))}
          onChange={handleEventChange}
          withSearchInput
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
