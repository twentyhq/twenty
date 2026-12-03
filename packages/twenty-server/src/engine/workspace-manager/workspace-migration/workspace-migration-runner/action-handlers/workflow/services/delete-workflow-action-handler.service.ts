import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteWorkflowAction,
  UniversalDeleteWorkflowAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow/types/workspace-migration-workflow-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  type WorkspaceMigrationFlatActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteWorkflowActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'workflow',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteWorkflowAction>,
  ): Promise<FlatDeleteWorkflowAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  protected override getDeferredOperations({
    flatAction,
  }: WorkspaceMigrationFlatActionRunnerContext<FlatDeleteWorkflowAction>) {
    return [
      {
        name: 'delete_workflowRuns' as const,
        payload: { coreWorkflowId: flatAction.entityId },
      },
    ];
  }
}
