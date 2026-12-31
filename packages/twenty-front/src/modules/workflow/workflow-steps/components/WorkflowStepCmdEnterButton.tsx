import { useIsWorkflowRunStepShownInPane } from '@/workflow/workflow-diagram/hooks/useIsWorkflowRunStepShownInPane';
import { WorkflowStepCmdEnterInPaneShortcutEffect } from '@/workflow/workflow-steps/components/WorkflowStepCmdEnterInPaneShortcutEffect';
import { WorkflowStepCmdEnterInSidePanelShortcutEffect } from '@/workflow/workflow-steps/components/WorkflowStepCmdEnterInSidePanelShortcutEffect';
import { Button } from 'twenty-ui/primitives/input';

export const WorkflowStepCmdEnterButton = ({
  title,
  onClick,
  disabled = false,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
}) => {
  const isWorkflowRunStepShownInPane = useIsWorkflowRunStepShownInPane();

  return (
    <>
      {isWorkflowRunStepShownInPane ? (
        <WorkflowStepCmdEnterInPaneShortcutEffect onCmdEnter={onClick} />
      ) : (
        <WorkflowStepCmdEnterInSidePanelShortcutEffect onCmdEnter={onClick} />
      )}
      <Button
        size="sm"
        onClick={onClick}
        disabled={disabled}
        shortcut={['Mod', 'Enter']}
        variant={disabled ? 'outline' : 'solid'}
        color="accent"
      >
        {title}
      </Button>
    </>
  );
};
