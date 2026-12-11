import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';
import { type WorkflowExecutionContext } from 'src/modules/workflow/workflow-executor/types/workflow-execution-context.type';
import { getManualRunWorkspaceMemberId } from 'src/modules/workflow/workflow-executor/utils/get-manual-run-workspace-member-id.util';

export const buildWorkflowActorMetadata = (
  executionContext: Pick<
    WorkflowExecutionContext,
    'initiator' | 'workflowId' | 'workflowName'
  > & {
    application: Pick<WorkflowExecutionContext['application'], 'id'>;
  },
): ActorMetadata => {
  if (
    !isDefined(getManualRunWorkspaceMemberId(executionContext.initiator))
  ) {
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
