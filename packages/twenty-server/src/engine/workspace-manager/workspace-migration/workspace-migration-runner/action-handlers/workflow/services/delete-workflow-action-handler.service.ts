import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import {
  FlatDeleteWorkflowAction,
  UniversalDeleteWorkflowAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow/types/workspace-migration-workflow-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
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

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteWorkflowAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const metadataShareRepository =
      queryRunner.manager.getRepository<MetadataShareEntity>(
        MetadataShareEntity,
      );

    await metadataShareRepository.delete({
      workspaceId,
      metadataName: flatAction.metadataName,
      metadataId: flatAction.entityId,
    });

    const workflowRepository =
      queryRunner.manager.getRepository<WorkflowEntity>(WorkflowEntity);

    await workflowRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatDeleteWorkflowAction>,
  ): Promise<void> {
    return;
  }

  protected override getDeferredOperations({
    flatAction,
  }: WorkspaceMigrationActionRunnerContext<FlatDeleteWorkflowAction>) {
    return [
      {
        name: 'delete_workflowRuns' as const,
        payload: { coreWorkflowId: flatAction.entityId },
      },
    ];
  }
}
