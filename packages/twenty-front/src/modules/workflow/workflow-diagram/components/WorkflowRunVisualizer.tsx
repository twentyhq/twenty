import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useWorkflowRun } from '@/workflow/hooks/useWorkflowRun';
import { WorkflowRunDiagramCanvas } from '@/workflow/workflow-diagram/components/WorkflowRunDiagramCanvas';
import { WorkflowRunDiagramOrStep } from '@/workflow/workflow-diagram/components/WorkflowRunDiagramOrStep';
import { useIsWorkflowRunStepShownInPane } from '@/workflow/workflow-diagram/hooks/useIsWorkflowRunStepShownInPane';
import { workflowDiagramStatusComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramStatusComponentState';
import { isDefined } from 'twenty-shared/utils';

export const WorkflowRunVisualizer = ({
  workflowRunId,
}: {
  workflowRunId: string;
}) => {
  const workflowRun = useWorkflowRun({ workflowRunId });
  const workflowDiagramStatus = useAtomComponentStateValue(
    workflowDiagramStatusComponentState,
  );
  const isWorkflowRunStepShownInPane = useIsWorkflowRunStepShownInPane();

  if (
    !isDefined(workflowRun) ||
    workflowDiagramStatus === 'computing-diagram'
  ) {
    return null;
  }

  if (isWorkflowRunStepShownInPane) {
    return (
      <WorkflowRunDiagramOrStep
        workflowRunId={workflowRunId}
        workflowRunStatus={workflowRun.status}
      />
    );
  }

  return (
    <WorkflowRunDiagramCanvas
      workflowRunId={workflowRunId}
      workflowRunStatus={workflowRun.status}
    />
  );
};
