import { Injectable } from '@nestjs/common';

import {
  type GridPosition,
  PageLayoutTabLayoutMode,
} from 'twenty-shared/types';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

const DEFAULT_LEGACY_GRID_POSITION: GridPosition = {
  row: 0,
  column: 0,
  rowSpan: 1,
  columnSpan: 12,
};

@Injectable()
export class CreatePageLayoutWidgetActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'pageLayoutWidget',
) {
  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<
      AllFlatWorkspaceMigrationAction<'create', 'pageLayoutWidget'>
    >,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities.map((flatEntity) => ({
        ...flatEntity,
        gridPosition:
          flatEntity.gridPosition ??
          (flatEntity.position?.layoutMode === PageLayoutTabLayoutMode.GRID
            ? {
                row: flatEntity.position.row,
                column: flatEntity.position.column,
                rowSpan: flatEntity.position.rowSpan,
                columnSpan: flatEntity.position.columnSpan,
              }
            : DEFAULT_LEGACY_GRID_POSITION),
      })),
    });
  }
}
