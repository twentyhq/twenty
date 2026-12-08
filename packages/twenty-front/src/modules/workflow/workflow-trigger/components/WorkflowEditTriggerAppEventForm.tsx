import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { Select } from '@/ui/input/components/Select';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowEditTriggerAppEventInputSelect } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerAppEventInputSelect';
import { useAppEventsForWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useAppEventsForWorkflowTrigger';
import { buildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/utils/buildAppEventWorkflowTrigger';
import { getAppEventSelectOptions } from '@/workflow/workflow-trigger/utils/getAppEventSelectOptions';
import { getAppEventTriggerInputFields } from '@/workflow/workflow-trigger/utils/getAppEventTriggerInputFields';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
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
  const { appEvents } = useAppEventsForWorkflowTrigger();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { eventUniversalIdentifier, input: triggerInput } = trigger.settings;

  const inputFields = getAppEventTriggerInputFields(
    appEvents.find(
      (appEvent) => appEvent.universalIdentifier === eventUniversalIdentifier,
    )?.schema,
  );

  const eventOptions = getAppEventSelectOptions({
    appEvents,
    currentWorkspace,
  }).map(({ applicationId, ...option }) => ({
    ...option,
    LeftComponent: <AppMenuItemIcon applicationId={applicationId} />,
  }));

  // Keep a saved event visible while events load or after its app is removed
  const selectedEventOptions =
    isNonEmptyString(eventUniversalIdentifier) &&
    !eventOptions.some((option) => option.value === eventUniversalIdentifier)
      ? [
          {
            label: trigger.name ?? eventUniversalIdentifier,
            value: eventUniversalIdentifier,
          },
        ]
      : [];

  const handleEventChange = (selectedEventUniversalIdentifier: string) => {
    const appEvent = appEvents.find(
      (event) => event.universalIdentifier === selectedEventUniversalIdentifier,
    );

    if (triggerOptions.readonly || !isDefined(appEvent)) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      ...buildAppEventWorkflowTrigger(appEvent),
    });
  };

  const handleInputChange = (name: string, value: string) => {
    if (triggerOptions.readonly) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...trigger.settings,
        input: { ...triggerInput, [name]: value },
      },
    });
  };

  return (
    <>
      <WorkflowStepBody>
        <Select
          dropdownId="workflow-edit-trigger-app-event"
          label={t`Event`}
          fullWidth
          disabled={triggerOptions.readonly}
          value={eventUniversalIdentifier}
          emptyOption={{ label: t`Select an event`, value: '' }}
          options={[...eventOptions, ...selectedEventOptions]}
          onChange={handleEventChange}
          withSearchInput
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />
        {inputFields.map(
          ({ name, label, optionsLogicFunctionUniversalIdentifier }) => (
            <WorkflowEditTriggerAppEventInputSelect
              key={`${eventUniversalIdentifier}-${name}`}
              label={label}
              optionsLogicFunctionUniversalIdentifier={
                optionsLogicFunctionUniversalIdentifier
              }
              value={triggerInput?.[name]}
              triggerInput={triggerInput}
              readonly={triggerOptions.readonly === true}
              onChange={(value) => handleInputChange(name, value)}
            />
          ),
        )}
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
