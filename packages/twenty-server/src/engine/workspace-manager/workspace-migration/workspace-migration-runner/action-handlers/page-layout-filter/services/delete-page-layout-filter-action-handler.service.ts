import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { PageLayoutFilterEntity } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import {
  FlatDeletePageLayoutFilterAction,
  UniversalDeletePageLayoutFilterAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter/types/workspace-migration-page-layout-filter-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeletePageLayoutFilterActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'pageLayoutFilter',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeletePageLayoutFilterAction>,
  ): Promise<FlatDeletePageLayoutFilterAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeletePageLayoutFilterAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const pageLayoutFilterRepository =
      queryRunner.manager.getRepository<PageLayoutFilterEntity>(
        PageLayoutFilterEntity,
      );

    await pageLayoutFilterRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatDeletePageLayoutFilterAction>,
  ): Promise<void> {
    return;
  }
}
