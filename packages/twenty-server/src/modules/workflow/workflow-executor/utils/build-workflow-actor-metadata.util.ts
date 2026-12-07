import { type ActorMetadata } from 'twenty-shared/types';

import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';
import { type WorkflowExecutionContext } from 'src/modules/workflow/workflow-executor/types/workflow-execution-context.type';

export const buildWorkflowActorMetadata = (
  executionContext: Pick<
    WorkflowExecutionContext,
    'isActingOnBehalfOfUser' | 'initiator' | 'workflowId' | 'workflowName'
  > & {
    application: Pick<WorkflowExecutionContext['application'], 'id'>;
  },
): ActorMetadata => {
  if (!executionContext.isActingOnBehalfOfUser) {
    return buildCreatedByFromWorkflow({
      workflow: {
        id: executionContext.workflowId,
        name: executionContext.workflowName,
      },
      applicationId: executionContext.application.id,
    });
  }

  return {
    ...executionContext.initiator,
    context: {
      ...executionContext.initiator.context,
      workflowId: executionContext.workflowId,
    },
  };
};
