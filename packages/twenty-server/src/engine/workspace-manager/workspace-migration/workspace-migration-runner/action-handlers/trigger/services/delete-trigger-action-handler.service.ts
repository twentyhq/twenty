import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { TriggerEntity } from 'src/engine/metadata-modules/trigger/entities/trigger.entity';
import {
  FlatDeleteTriggerAction,
  UniversalDeleteTriggerAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/trigger/types/workspace-migration-trigger-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteTriggerActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'trigger',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteTriggerAction>,
  ): Promise<FlatDeleteTriggerAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteTriggerAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const triggerRepository =
      queryRunner.manager.getRepository<TriggerEntity>(TriggerEntity);

    await triggerRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatDeleteTriggerAction>,
  ): Promise<void> {
    return;
  }
}
