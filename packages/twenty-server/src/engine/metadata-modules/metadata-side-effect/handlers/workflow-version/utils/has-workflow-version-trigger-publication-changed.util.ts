import { fastDeepEqual } from 'twenty-shared/utils';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';

type WorkflowVersionTriggerPublication = Pick<
  UniversalFlatWorkflowVersion,
  'status' | 'triggers'
>;

export const hasWorkflowVersionTriggerPublicationChanged = ({
  existingWorkflowVersion,
  updatedWorkflowVersion,
}: {
  existingWorkflowVersion: WorkflowVersionTriggerPublication | undefined;
  updatedWorkflowVersion: WorkflowVersionTriggerPublication;
}): boolean => {
  if (existingWorkflowVersion?.status !== updatedWorkflowVersion.status) {
    return true;
  }

  return (
    updatedWorkflowVersion.status === WorkflowVersionStatus.ACTIVE &&
    !fastDeepEqual(
      existingWorkflowVersion?.triggers,
      updatedWorkflowVersion.triggers,
    )
  );
};
