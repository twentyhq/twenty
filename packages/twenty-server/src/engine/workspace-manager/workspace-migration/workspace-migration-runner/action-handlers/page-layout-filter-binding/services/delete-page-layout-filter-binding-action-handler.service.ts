import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { PageLayoutFilterBindingEntity } from 'src/engine/metadata-modules/page-layout-filter-binding/entities/page-layout-filter-binding.entity';
import {
  FlatDeletePageLayoutFilterBindingAction,
  UniversalDeletePageLayoutFilterBindingAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter-binding/types/workspace-migration-page-layout-filter-binding-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeletePageLayoutFilterBindingActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'pageLayoutFilterBinding',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeletePageLayoutFilterBindingAction>,
  ): Promise<FlatDeletePageLayoutFilterBindingAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeletePageLayoutFilterBindingAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const pageLayoutFilterBindingRepository =
      queryRunner.manager.getRepository<PageLayoutFilterBindingEntity>(
        PageLayoutFilterBindingEntity,
      );

    await pageLayoutFilterBindingRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }
}
