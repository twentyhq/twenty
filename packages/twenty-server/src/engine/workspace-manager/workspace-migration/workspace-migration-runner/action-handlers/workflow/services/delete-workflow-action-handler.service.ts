import { Injectable } from '@nestjs/common';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteWorkflowActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'workflow',
) {
  protected override getDeferredOperations({
    flatAction,
  }: WorkspaceMigrationActionRunnerContext<
    AllFlatWorkspaceMigrationAction<'delete', 'workflow'>
  >) {
    return [
      {
        name: 'delete_workflowRuns' as const,
        payload: { coreWorkflowId: flatAction.entityId },
      },
    ];
  }
}
