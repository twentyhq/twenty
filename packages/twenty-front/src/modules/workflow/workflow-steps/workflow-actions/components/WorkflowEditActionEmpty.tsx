import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { SidePanelWorkflowSelectAction } from '@/side-panel/pages/workflow/action/components/SidePanelWorkflowSelectAction';
import { SidePanelWorkflowEditStepType } from '@/side-panel/pages/workflow/step/edit/components/SidePanelWorkflowEditStepType';
import { type WorkflowEmptyAction } from '@/workflow/types/Workflow';

type WorkflowEditActionEmptyProps = Pick<
  WorkflowActionEditorProps<WorkflowEmptyAction>,
  'actionOptions'
>;

export const WorkflowEditActionEmpty = ({
  actionOptions,
}: WorkflowEditActionEmptyProps) => {
  if (actionOptions.readonly) {
    return <SidePanelWorkflowSelectAction onActionSelected={() => {}} />;
  }

  return <SidePanelWorkflowEditStepType />;
};
