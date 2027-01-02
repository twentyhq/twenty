import { HeaderIdentifier } from '@/ui/layout/page/components/HeaderIdentifier';
import { type WorkflowDiagramStepNodeData } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { WorkflowDiagramStepNodeIcon } from '@/workflow/workflow-diagram/workflow-nodes/components/WorkflowDiagramStepNodeIcon';
import { useWorkflowNodeLabel } from '@/workflow/workflow-diagram/workflow-nodes/hooks/useWorkflowNodeLabel';

type WorkflowRunStepIdentifierProps = {
  stepNodeData: WorkflowDiagramStepNodeData;
};

export const WorkflowRunStepIdentifier = ({
  stepNodeData,
}: WorkflowRunStepIdentifierProps) => {
  const stepNodeLabel = useWorkflowNodeLabel(stepNodeData);

  return (
    <HeaderIdentifier
      icon={<WorkflowDiagramStepNodeIcon data={stepNodeData} />}
      title={stepNodeData.name}
      label={stepNodeLabel}
    />
  );
};
