import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateViewFilterAction,
  UniversalCreateViewFilterAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-filter/types/workspace-migration-view-filter-action.type';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateViewFilterActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'viewFilter',
) {
  override async transpileUniversalFlatEntityToFlatEntity({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateViewFilterAction>): Promise<
    FlatCreateViewFilterAction['flatEntities'][number]
  > {
    const {
      fieldMetadataId,
      viewId,
      viewFilterGroupId,
      relationTargetFieldMetadataId,
    } = resolveUniversalRelationIdentifiersToIds({
      preallocatedIdByUniversalIdentifierByMetadataName,
      flatEntityMaps: allFlatEntityMaps,
      metadataName: action.metadataName,
      universalForeignKeyValues: universalFlatEntity,
    });

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'viewFilter',
      });

    return {
      ...universalFlatEntity,
      fieldMetadataId,
      viewId,
      viewFilterGroupId,
      relationTargetFieldMetadataId,
      id,
      applicationId: flatApplication.id,
      workspaceId,
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFilterAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFilterAction>,
  ): Promise<void> {
    return;
  }
}
