import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type CoreWorkflowPermissionFlag } from 'src/engine/core-modules/workflow/types/core-workflow-permission-flag.type';
import {
  WorkflowQueryValidationException,
  WorkflowQueryValidationExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-query-validation.exception';

const USER_FRIENDLY_MESSAGE_BY_PERMISSION_FLAG: Record<
  CoreWorkflowPermissionFlag,
  MessageDescriptor
> = {
  // Same message as a missing workflow, so a private one does not announce that it exists.
  [ItemPermissionFlag.WORKFLOW_READ]: msg`Workflow not found`,
  [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE]: msg`You cannot create this workflow`,
  [ItemPermissionFlag.WORKFLOW_CREATE]: msg`You cannot create this workflow`,
  [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE]: msg`You cannot create this workflow`,
  [ItemPermissionFlag.WORKFLOW_UPDATE]: msg`You cannot edit this workflow`,
  [ItemPermissionFlag.WORKFLOW_DELETE]: msg`Only the workspace member who created this workflow can delete it`,
  [ItemPermissionFlag.WORKFLOW_RUN]: msg`You cannot run this workflow`,
};

export const buildCoreWorkflowNotPermittedException = ({
  coreWorkflowId,
  permissionFlag,
}: {
  coreWorkflowId: string;
  permissionFlag: CoreWorkflowPermissionFlag;
}) =>
  new WorkflowQueryValidationException(
    `'${permissionFlag}' is not permitted on core workflow '${coreWorkflowId}'`,
    WorkflowQueryValidationExceptionCode.FORBIDDEN,
    {
      userFriendlyMessage:
        USER_FRIENDLY_MESSAGE_BY_PERMISSION_FLAG[permissionFlag],
    },
  );
