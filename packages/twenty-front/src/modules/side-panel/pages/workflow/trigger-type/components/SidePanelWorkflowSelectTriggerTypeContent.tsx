import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useSidePanelWorkflowIdOrThrow } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowIdOrThrow';
import { useSidePanelWorkflowNavigation } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowNavigation';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useFlowOrThrow } from '@/workflow/hooks/useFlowOrThrow';
import {
  type WorkflowTrigger,
  type WorkflowTriggerType,
} from '@/workflow/types/Workflow';
import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { OTHER_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/OtherTriggerTypes';
import { TriggerTypePicker } from '@/triggers/components/TriggerTypePicker';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { type TriggerTypeOption } from '@/triggers/types/TriggerTypeOption';
import { useBuildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useBuildAppEventWorkflowTrigger';
import { useUpdateTrigger } from '@/workflow/workflow-trigger/hooks/useUpdateTrigger';
import { getTriggerDefaultDefinition } from '@/workflow/workflow-trigger/utils/getTriggerDefaultDefinition';
import { isDefined } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { useIcons } from 'twenty-ui/icon/provider';

export const SidePanelWorkflowSelectTriggerTypeContent = () => {
  const { getIcon } = useIcons();
  const workflowId = useSidePanelWorkflowIdOrThrow();
  const { updateTriggerNow } = useUpdateTrigger();

  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const setWorkflowSelectedNode = useSetAtomComponentState(
    workflowSelectedNodeComponentState,
  );
  const { openWorkflowEditStepInSidePanel } = useSidePanelWorkflowNavigation();
  const flow = useFlowOrThrow();

  const { selectableAppEvents } = useAppEvents();
  const buildAppEventWorkflowTrigger = useBuildAppEventWorkflowTrigger();

  const selectTrigger = async ({
    trigger,
    displayName,
    icon,
  }: {
    trigger: WorkflowTrigger;
    displayName: string;
    icon: string;
  }) => {
    const updatedTrigger: WorkflowTrigger = isDefined(flow.trigger)
      ? {
          ...trigger,
          position: flow.trigger.position,
          nextStepIds: flow.trigger.nextStepIds,
        }
      : trigger;

    await updateTriggerNow(updatedTrigger);

    setWorkflowSelectedNode(TRIGGER_STEP_ID);

    openWorkflowEditStepInSidePanel({
      workflowId,
      title: getWorkflowStepDisplayName({
        name: displayName,
        type: updatedTrigger.type,
      }),
      icon: getIcon(icon),
      stepId: TRIGGER_STEP_ID,
    });
  };

  const buildTriggerTypeOption = ({
    type,
    defaultLabel,
    icon,
  }: {
    type: WorkflowTriggerType;
    defaultLabel: string;
    icon: string;
  }): TriggerTypeOption => ({
    id: defaultLabel,
    label: getWorkflowStepDisplayName({ name: defaultLabel, type }),
    icon,
    onSelect: () =>
      selectTrigger({
        trigger: getTriggerDefaultDefinition({
          defaultLabel,
          type,
          activeNonSystemObjectMetadataItems,
        }),
        displayName: defaultLabel,
        icon,
      }),
  });

  return (
    <TriggerTypePicker
      recordTriggerOptions={DATABASE_TRIGGER_TYPES.map(buildTriggerTypeOption)}
      otherTriggerOptions={[
        OTHER_TRIGGER_TYPES.MANUAL,
        OTHER_TRIGGER_TYPES.CRON,
        OTHER_TRIGGER_TYPES.WEBHOOK,
      ].map(buildTriggerTypeOption)}
      appEvents={selectableAppEvents}
      onAppEventSelect={(appEvent) =>
        selectTrigger({
          trigger: buildAppEventWorkflowTrigger(appEvent),
          displayName: appEvent.label,
          icon: OTHER_TRIGGER_TYPES.APP_EVENT.icon,
        })
      }
    />
  );
};
