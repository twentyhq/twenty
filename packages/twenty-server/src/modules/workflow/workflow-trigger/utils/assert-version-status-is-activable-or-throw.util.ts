import { msg } from '@lingui/core/macro';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import {
  WorkflowTriggerException,
  WorkflowTriggerExceptionCode,
} from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';

export function assertVersionStatusIsActivableOrThrow({
  status,
  isLastPublishedVersion,
}: {
  status: WorkflowVersionStatus;
  isLastPublishedVersion: boolean;
}) {
  const isDraft = status === WorkflowVersionStatus.DRAFT;

  const isLastPublishedVersionDeactivated =
    status === WorkflowVersionStatus.DEACTIVATED && isLastPublishedVersion;

  if (!isDraft && !isLastPublishedVersionDeactivated) {
    throw new WorkflowTriggerException(
      'Cannot activate non-draft or non-last-published version',
      WorkflowTriggerExceptionCode.INVALID_INPUT,
      {
        userFriendlyMessage: msg`Cannot activate non-draft or non-last-published version`,
      },
    );
  }
}
