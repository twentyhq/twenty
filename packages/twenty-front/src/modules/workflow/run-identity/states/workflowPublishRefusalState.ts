import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

type WorkflowPublishRefusal = {
  coreWorkflowId: string;
  workflowVersionId: string;
  reason: string;
};

export const workflowPublishRefusalState =
  createAtomState<WorkflowPublishRefusal | null>({
    key: 'workflowPublishRefusalState',
    defaultValue: null,
  });
