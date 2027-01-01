import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useGetUpdatableWorkflowVersionOrThrow } from '@/workflow/hooks/useGetUpdatableWorkflowVersionOrThrow';
import { useDeleteWorkflowVersionStep } from '@/workflow/workflow-steps/hooks/useDeleteWorkflowVersionStep';
import { useStepsOutputSchema } from '@/workflow/workflow-variables/hooks/useStepsOutputSchema';

export const useDeleteStep = () => {
  const { deleteWorkflowVersionStep } = useDeleteWorkflowVersionStep();
  const { deleteStepsOutputSchema } = useStepsOutputSchema();

  const { getUpdatableWorkflowVersion } =
    useGetUpdatableWorkflowVersionOrThrow();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const deleteStep = async (stepId: string) => {
    const workflowVersionId = await getUpdatableWorkflowVersion();

    await deleteWorkflowVersionStep({
      workflowVersionId,
      stepId,
    });

    closeSidePanelMenu();

    deleteStepsOutputSchema({
      stepIds: [stepId],
      workflowVersionId,
    });
  };

  return {
    deleteStep,
  };
};
