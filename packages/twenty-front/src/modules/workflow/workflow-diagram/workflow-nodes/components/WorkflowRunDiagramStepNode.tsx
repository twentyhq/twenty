import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useWorkflowRun } from '@/workflow/hooks/useWorkflowRun';
import { useWorkflowRunIdOrThrow } from '@/workflow/hooks/useWorkflowRunIdOrThrow';
import { workflowVisualizerWorkflowIdComponentState } from '@/workflow/states/workflowVisualizerWorkflowIdComponentState';
import { type WorkflowRunStepStatus } from '@/workflow/types/Workflow';
import { WORKFLOW_DIAGRAM_STEP_NODE_BASE_CLICK_OUTSIDE_ID } from '@/workflow/workflow-diagram/constants/WorkflowDiagramStepNodeClickOutsideId';
import { useIsWorkflowRunStepShownInPane } from '@/workflow/workflow-diagram/hooks/useIsWorkflowRunStepShownInPane';
import { useOpenWorkflowRunStep } from '@/workflow/workflow-diagram/hooks/useOpenWorkflowRunStep';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { type WorkflowRunDiagramStepNodeData } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { getWorkflowDiagramColors } from '@/workflow/workflow-diagram/utils/getWorkflowDiagramColors';
import { getWorkflowNodeIconKey } from '@/workflow/workflow-diagram/utils/getWorkflowNodeIconKey';
import { WorkflowDiagramHandleSource } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowDiagramHandleSource';
import { WorkflowDiagramHandleTarget } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowDiagramHandleTarget';
import { WorkflowDiagramStepNodeIcon } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowDiagramStepNodeIcon';
import { WorkflowNodeContainer } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowNodeContainer';
import { WorkflowNodeIconContainer } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowNodeIconContainer';
import { WorkflowNodeLabel } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowNodeLabel';
import { WorkflowNodeRightPart } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowNodeRightPart';
import { WorkflowNodeTitle } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowNodeTitle';
import { WORKFLOW_DIAGRAM_NODE_DEFAULT_SOURCE_HANDLE_ID } from '@/workflow/workflow-diagram/workflow-nodes/constants/WorkflowDiagramNodeDefaultSourceHandleId';
import { useWorkflowNodeLabel } from '@/workflow/workflow-diagram/workflow-nodes/hooks/useWorkflowNodeLabel';
import { getNodeIterationCount } from '@/workflow/workflow-diagram/workflow-nodes/utils/getNodeIterationCount';
import { styled } from '@linaria/react';
import { Position } from '@xyflow/react';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { StepStatus } from 'twenty-shared/workflow';
import { IconCheck, IconX } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Loader } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledNodeLabelWithCounterPart = styled.div`
  align-items: center;
  align-self: stretch;
  box-sizing: border-box;
  column-gap: ${themeCssVariables.spacing[2]};
  display: flex;
  height: 14px;
  justify-content: space-between;
`;

const StyledStatusIconsContainer = styled.div`
  align-items: center;
  box-sizing: border-box;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  justify-content: flex-end;
`;

const StyledColorIcon = styled.div<{
  color: string;
}>`
  align-items: center;
  background: ${({ color }) => color};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  display: flex;
  height: 14px;
  justify-content: center;
  width: 14px;
`;

const StyledIterationCounter = styled.div<{
  runStatus?: WorkflowRunStepStatus;
}>`
  color: ${({ runStatus }) =>
    getWorkflowDiagramColors({ runStatus }).unselected.color};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledRightPartContainer = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

export const WorkflowRunDiagramStepNode = ({
  id,
  data,
}: {
  id: string;
  data: WorkflowRunDiagramStepNodeData;
}) => {
  const { getIcon } = useIcons();

  const workflowVisualizerWorkflowId = useAtomComponentStateValue(
    workflowVisualizerWorkflowIdComponentState,
  );
  const workflowRunId = useWorkflowRunIdOrThrow();

  const [workflowSelectedNode, setWorkflowSelectedNode] = useAtomComponentState(
    workflowSelectedNodeComponentState,
  );

  const selected = workflowSelectedNode === id;

  const { openWorkflowRunStep } = useOpenWorkflowRunStep();
  const isWorkflowRunStepShownInPane = useIsWorkflowRunStepShownInPane();

  const { commandMenuContextApi } = useContext(CommandMenuContext);
  const isInSidePanel = commandMenuContextApi.isInSidePanel;

  const setSidePanelNavigationStack = useSetAtomState(
    sidePanelNavigationStackState,
  );

  const workflowRun = useWorkflowRun({ workflowRunId });

  const stepInfo = workflowRun?.state?.stepInfos[data.stepId];

  const iterationCount =
    data.nodeType === 'action' && isDefined(stepInfo)
      ? getNodeIterationCount({ stepInfo })
      : 0;

  const nodeLabel = useWorkflowNodeLabel(data);

  const handleClick = () => {
    if (!isDefined(workflowVisualizerWorkflowId)) {
      throw new Error(doNotTranslate('Workflow ID must be defined'));
    }

    if (!isInSidePanel && !isWorkflowRunStepShownInPane) {
      setSidePanelNavigationStack([]);
    }

    setWorkflowSelectedNode(id);

    openWorkflowRunStep({
      workflowId: workflowVisualizerWorkflowId,
      workflowRunId,
      title: data.name,
      icon: getIcon(getWorkflowNodeIconKey(data)),
      workflowSelectedNode: id,
      stepExecutionStatus: data.runStatus,
    });
  };

  return (
    <>
      <WorkflowNodeContainer
        data-click-outside-id={WORKFLOW_DIAGRAM_STEP_NODE_BASE_CLICK_OUTSIDE_ID}
        runStatus={data.runStatus}
        onClick={handleClick}
        selected={selected}
        targetHandleCount={data.targetHandleIds?.length}
      >
        <WorkflowDiagramHandleTarget targetHandleIds={data.targetHandleIds} />
        <WorkflowNodeIconContainer>
          <WorkflowDiagramStepNodeIcon data={data} />
        </WorkflowNodeIconContainer>

        <WorkflowNodeRightPart>
          <StyledNodeLabelWithCounterPart>
            <WorkflowNodeLabel runStatus={data.runStatus} selected={selected}>
              {nodeLabel}
            </WorkflowNodeLabel>

            <StyledRightPartContainer>
              {iterationCount > 0 && (
                <StyledIterationCounter runStatus={data.runStatus}>
                  {iterationCount}
                </StyledIterationCounter>
              )}

              {(data.runStatus === StepStatus.SUCCESS ||
                data.runStatus === StepStatus.STOPPED) && (
                <StyledStatusIconsContainer>
                  <StyledColorIcon
                    color={themeCssVariables.tag.background.turquoise}
                  >
                    <IconCheck
                      color={themeCssVariables.tag.text.turquoise}
                      size={14}
                    />
                  </StyledColorIcon>
                </StyledStatusIconsContainer>
              )}

              {(data.runStatus === StepStatus.FAILED ||
                data.runStatus === StepStatus.FAILED_SAFELY) && (
                <StyledStatusIconsContainer>
                  <StyledColorIcon color={themeCssVariables.tag.background.red}>
                    <IconX color={themeCssVariables.tag.text.red} size={14} />
                  </StyledColorIcon>
                </StyledStatusIconsContainer>
              )}

              {(data.runStatus === StepStatus.RUNNING ||
                data.runStatus === StepStatus.PENDING) && (
                <StyledStatusIconsContainer>
                  <Loader color="yellow" />
                </StyledStatusIconsContainer>
              )}
            </StyledRightPartContainer>
          </StyledNodeLabelWithCounterPart>

          <WorkflowNodeTitle runStatus={data.runStatus} selected={selected}>
            {data.name}
          </WorkflowNodeTitle>
        </WorkflowNodeRightPart>
      </WorkflowNodeContainer>

      <WorkflowDiagramHandleSource
        id={WORKFLOW_DIAGRAM_NODE_DEFAULT_SOURCE_HANDLE_ID}
        type="source"
        position={Position.Bottom}
        disableHoverEffect
        selected={selected}
        runStatus={data.runStatus}
      />

      {isDefined(data.rightHandleOptions) && (
        <WorkflowDiagramHandleSource
          id={data.rightHandleOptions.id}
          type="source"
          position={Position.Right}
          disableHoverEffect
          selected={selected}
          runStatus={data.runStatus}
        />
      )}
    </>
  );
};
