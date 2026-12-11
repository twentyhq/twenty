import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  type FlatCreateViewFilterGroupAction,
  type UniversalCreateViewFilterGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-filter-group/types/workspace-migration-view-filter-group-action.type';
import {
  type WorkspaceMigrationActionRunnerArgs,
  type WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateViewFilterGroupActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'viewFilterGroup',
) {
  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateViewFilterGroupAction>): Promise<FlatCreateViewFilterGroupAction> {
    const [universalFlatEntity] = action.flatEntities;

    const { parentViewFilterGroupId, viewId } =
      resolveUniversalRelationIdentifiersToIds({
        flatEntityMaps: allFlatEntityMaps,
        metadataName: action.metadataName,
        universalForeignKeyValues: universalFlatEntity,
      });

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'viewFilterGroup',
      });

    return {
      ...action,
      flatEntities: [
        {
          ...universalFlatEntity,
          parentViewFilterGroupId,
          viewId,
          id:
            action.createdEntityIdByUniversalIdentifier?.[
              universalFlatEntity.universalIdentifier
            ] ?? v4(),
          applicationId: flatApplication.id,
          workspaceId,
          childViewFilterGroupIds: [],
          viewFilterIds: [],
          ...emptyUniversalForeignKeyAggregators,
        },
      ],
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFilterGroupAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFilterGroupAction>,
  ): Promise<void> {
    return;
  }
}
