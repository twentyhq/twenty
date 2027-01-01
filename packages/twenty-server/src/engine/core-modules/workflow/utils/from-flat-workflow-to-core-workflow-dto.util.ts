import { type CoreWorkflowDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow.dto';
import { type CoreWorkflowCallerPermissions } from 'src/engine/core-modules/workflow/types/core-workflow-caller-permissions.type';
import { type WorkflowStatus } from 'src/engine/core-modules/workflow/enums/workflow-status.enum';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { isPrivatableEntityOwnedByCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-owned-by-caller.util';

export const fromFlatWorkflowToCoreWorkflowDto = ({
  flatWorkflow,
  statuses,
  callerPermissions,
}: {
  flatWorkflow: FlatWorkflow;
  statuses: WorkflowStatus[];
  callerPermissions: CoreWorkflowCallerPermissions;
}): CoreWorkflowDTO => ({
  id: flatWorkflow.id,
  name: flatWorkflow.name,
  statuses,
  lastPublishedCoreWorkflowVersionId:
    flatWorkflow.lastPublishedCoreWorkflowVersionId,
  applicationId: flatWorkflow.applicationId,
  workspaceWorkflowId: flatWorkflow.workspaceWorkflowId,
  isSystem: flatWorkflow.isSystem,
  isPrivate: flatWorkflow.isPrivate,
  canChangeVisibility: isPrivatableEntityOwnedByCaller({
    privatableEntity: flatWorkflow,
  }),
  ...callerPermissions,
  createdAt: flatWorkflow.createdAt,
  updatedAt: flatWorkflow.updatedAt,
});
