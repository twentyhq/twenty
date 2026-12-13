import { isDefined } from 'twenty-shared/utils';

import { type CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';

// Tools that act on a version also accept the version alone and find its workflow
export const resolveCoreWorkflowIdOrThrow = async ({
  coreWorkflowVersionListService,
  workspaceId,
  coreWorkflowId,
  coreWorkflowVersionId,
}: {
  coreWorkflowVersionListService: Pick<
    CoreWorkflowVersionListService,
    'findOneByCoreWorkflowVersionId'
  >;
  workspaceId: string;
  coreWorkflowId?: string;
  coreWorkflowVersionId?: string;
}): Promise<string> => {
  if (!isDefined(coreWorkflowVersionId)) {
    if (!isDefined(coreWorkflowId)) {
      throw new WorkflowVersionStepException(
        'Pass coreWorkflowId or coreWorkflowVersionId',
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
      );
    }

    return coreWorkflowId;
  }

  const coreWorkflowVersion =
    await coreWorkflowVersionListService.findOneByCoreWorkflowVersionId({
      workspaceId,
      callerApplication: undefined,
      coreWorkflowVersionId,
    });

  if (
    !isDefined(coreWorkflowVersion?.coreWorkflowId) ||
    (isDefined(coreWorkflowId) &&
      coreWorkflowVersion.coreWorkflowId !== coreWorkflowId)
  ) {
    throw new WorkflowVersionStepException(
      `Workflow version ${coreWorkflowVersionId} not found${isDefined(coreWorkflowId) ? ` in workflow ${coreWorkflowId}` : ''}`,
      WorkflowVersionStepExceptionCode.NOT_FOUND,
    );
  }

  return coreWorkflowVersion.coreWorkflowId;
};
