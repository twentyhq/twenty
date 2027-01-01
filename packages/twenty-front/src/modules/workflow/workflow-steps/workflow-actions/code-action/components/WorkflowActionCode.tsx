import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { type WorkflowCodeAction } from '@/workflow/types/Workflow';
import { lazy, Suspense } from 'react';
import { SidePanelSkeletonLoader } from '~/loading/components/SidePanelSkeletonLoader';

const WorkflowEditActionCode = lazy(() =>
  import('@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionCode').then(
    (module) => ({
      default: module.WorkflowEditActionCode,
    }),
  ),
);

const WorkflowReadonlyActionCode = lazy(() =>
  import('@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowReadonlyActionCode').then(
    (module) => ({
      default: module.WorkflowReadonlyActionCode,
    }),
  ),
);

type WorkflowActionCodeProps = WorkflowActionEditorProps<WorkflowCodeAction>;

export const WorkflowActionCode = ({
  action,
  actionOptions,
}: WorkflowActionCodeProps) => {
  return (
    <Suspense fallback={<SidePanelSkeletonLoader />}>
      {actionOptions.readonly ? (
        <WorkflowReadonlyActionCode action={action} />
      ) : (
        <WorkflowEditActionCode action={action} actionOptions={actionOptions} />
      )}
    </Suspense>
  );
};
