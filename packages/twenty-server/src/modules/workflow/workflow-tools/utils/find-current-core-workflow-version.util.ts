import { type CoreWorkflowVersionDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow-version.dto';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';

// The version the builder opens: the draft being edited, else the published one
export const findCurrentCoreWorkflowVersion = <
  TVersion extends Pick<CoreWorkflowVersionDTO, 'status'>,
>(
  versionsInCreationOrder: TVersion[],
): TVersion | undefined =>
  versionsInCreationOrder.find(
    ({ status }) => status === CoreWorkflowVersionStatus.DRAFT,
  ) ??
  versionsInCreationOrder.find(
    ({ status }) => status === CoreWorkflowVersionStatus.ACTIVE,
  ) ??
  [...versionsInCreationOrder]
    .reverse()
    .find(({ status }) => status === CoreWorkflowVersionStatus.DEACTIVATED);
