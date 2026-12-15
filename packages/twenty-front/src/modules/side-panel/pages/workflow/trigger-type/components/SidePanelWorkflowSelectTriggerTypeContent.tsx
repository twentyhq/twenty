import { AppMenuItem } from '@/applications/components/AppMenuItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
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
import { SidePanelStepListContainer } from '@/workflow/workflow-steps/components/SidePanelWorkflowSelectStepContainer';
import { SidePanelWorkflowSelectStepTitle } from '@/workflow/workflow-steps/components/SidePanelWorkflowSelectStepTitle';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { OTHER_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/OtherTriggerTypes';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';
import { useAppEventsForWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useAppEventsForWorkflowTrigger';
import { useBuildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useBuildAppEventWorkflowTrigger';
import { useUpdateTrigger } from '@/workflow/workflow-trigger/hooks/useUpdateTrigger';
import { getTriggerDefaultDefinition } from '@/workflow/workflow-trigger/utils/getTriggerDefaultDefinition';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import { useTheme } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

export const SidePanelWorkflowSelectTriggerTypeContent = () => {
  const { t } = useLingui();
  const theme = useTheme();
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

  const { appEvents } = useAppEventsForWorkflowTrigger();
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

  const handleTriggerTypeClick = ({
    type,
    defaultLabel,
    icon,
  }: {
    type: WorkflowTriggerType;
    defaultLabel: string;
    icon: string;
  }) => {
    return () =>
      selectTrigger({
        trigger: getTriggerDefaultDefinition({
          defaultLabel,
          type,
          activeNonSystemObjectMetadataItems,
        }),
        displayName: defaultLabel,
        icon,
      });
  };

  return (
    <SidePanelStepListContainer>
      <SidePanelWorkflowSelectStepTitle>
        {t`Data`}
      </SidePanelWorkflowSelectStepTitle>
      {DATABASE_TRIGGER_TYPES.map((action) => {
        const Icon = getIcon(action.icon);
        return (
          <ListItemButton
            key={action.defaultLabel}
            startIcon={
              <ListItemIconContainer>
                <Icon color={theme.color.blue} size={16} />
              </ListItemIconContainer>
            }
            onClick={handleTriggerTypeClick(action)}
          >
            {getWorkflowStepDisplayName({
              name: action.defaultLabel,
              type: action.type,
            })}
          </ListItemButton>
        );
      })}

      <SidePanelWorkflowSelectStepTitle>
        {t`Others`}
      </SidePanelWorkflowSelectStepTitle>
      {OTHER_TRIGGER_TYPES.map((action) => {
        const Icon = getIcon(action.icon);
        return (
          <ListItemButton
            key={action.defaultLabel}
            startIcon={
              <ListItemIconContainer>
                <Icon color={theme.color.purple} size={16} />
              </ListItemIconContainer>
            }
            onClick={handleTriggerTypeClick(action)}
          >
            {getWorkflowStepDisplayName({
              name: action.defaultLabel,
              type: action.type,
            })}
          </ListItemButton>
        );
      })}

      {isNonEmptyArray(appEvents) && (
        <>
          <SidePanelWorkflowSelectStepTitle>
            {t`Apps`}
          </SidePanelWorkflowSelectStepTitle>
          {appEvents.map((appEvent) => (
            <AppMenuItem
              key={appEvent.universalIdentifier}
              applicationId={appEvent.applicationId}
              text={appEvent.label}
              onClick={() =>
                selectTrigger({
                  trigger: buildAppEventWorkflowTrigger(appEvent),
                  displayName: appEvent.label,
                  icon: APP_EVENT_TRIGGER.icon,
                })
              }
            />
          ))}
        </>
      )}
    </SidePanelStepListContainer>
  );
};
