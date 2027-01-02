import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type WorkflowRunStatus } from '@/workflow/types/Workflow';
import { WorkflowRunDiagramCanvas } from '@/workflow/workflow-diagram/components/WorkflowRunDiagramCanvas';
import { WorkflowRunStepInPaneHeader } from '@/workflow/workflow-diagram/components/WorkflowRunStepInPaneHeader';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { WorkflowRunStepView } from '@/workflow/workflow-steps/components/WorkflowRunStepView';
import { getWorkflowRunStepTabListComponentInstanceId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepTabListComponentInstanceId';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100%;
  isolation: isolate;
  width: 100%;
`;

const StyledDiagramLayer = styled.div`
  grid-area: 1 / 1;
`;

const StyledStepLayer = styled.div`
  background: ${themeCssVariables.background.primary};
  display: flex;
  flex-direction: column;
  grid-area: 1 / 1;
  position: relative;
  z-index: 1;
`;

const StyledStepViewContainer = styled.div`
  flex: 1;
  min-height: 0;
`;

type WorkflowRunDiagramOrStepProps = {
  workflowRunId: string;
  workflowRunStatus: WorkflowRunStatus;
};

export const WorkflowRunDiagramOrStep = ({
  workflowRunId,
  workflowRunStatus,
}: WorkflowRunDiagramOrStepProps) => {
  const workflowSelectedNode = useAtomComponentStateValue(
    workflowSelectedNodeComponentState,
  );
  const isStepShown = isDefined(workflowSelectedNode);

  return (
    <StyledContainer>
      <StyledDiagramLayer inert={isStepShown}>
        <WorkflowRunDiagramCanvas
          workflowRunId={workflowRunId}
          workflowRunStatus={workflowRunStatus}
        />
      </StyledDiagramLayer>
      {isStepShown && (
        <StyledStepLayer>
          <WorkflowRunStepInPaneHeader stepId={workflowSelectedNode} />
          <StyledStepViewContainer>
            <WorkflowRunStepView
              tabListComponentInstanceId={getWorkflowRunStepTabListComponentInstanceId(
                { workflowRunId },
              )}
            />
          </StyledStepViewContainer>
        </StyledStepLayer>
      )}
    </StyledContainer>
  );
};
