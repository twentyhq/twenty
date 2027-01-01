import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { WorkflowRunStepIdentifier } from '@/workflow/workflow-diagram/components/WorkflowRunStepIdentifier';
import { useCloseWorkflowRunStep } from '@/workflow/workflow-diagram/hooks/useCloseWorkflowRunStep';
import { workflowDiagramComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramComponentState';
import { isStepNode } from '@/workflow/workflow-diagram/utils/isStepNode';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconChevronLeft } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledHeader = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]};
`;

type WorkflowRunStepInPaneHeaderProps = {
  stepId: string;
};

export const WorkflowRunStepInPaneHeader = ({
  stepId,
}: WorkflowRunStepInPaneHeaderProps) => {
  const { t } = useLingui();
  const workflowDiagram = useAtomComponentStateValue(
    workflowDiagramComponentState,
  );
  const { closeWorkflowRunStep } = useCloseWorkflowRunStep();

  const stepNode = workflowDiagram?.nodes
    .filter(isStepNode)
    .find((node) => node.id === stepId);

  return (
    <StyledHeader>
      <IconButton
        size="sm"
        variant="ghost"
        onClick={closeWorkflowRunStep}
        aria-label={t`Back`}
      >
        <IconChevronLeft />
      </IconButton>
      {isDefined(stepNode) && (
        <WorkflowRunStepIdentifier stepNodeData={stepNode.data} />
      )}
    </StyledHeader>
  );
};
