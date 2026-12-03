import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateViewAction,
  UniversalCreateViewAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view/types/workspace-migration-view-action.type';
import { fromUniversalOverridesToViewOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view/services/utils/from-universal-overrides-to-view-overrides.util';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateViewActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'view',
) {
  constructor() {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateViewAction>): Promise<
    FlatCreateViewAction['flatEntities'][number]
  > {
    const {
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
      listPinnedFieldMetadataId,
      kanbanAggregateOperationFieldMetadataId,
      mainGroupByFieldMetadataId,
      objectMetadataId,
    } = resolveUniversalRelationIdentifiersToIds({
      preallocatedIdByUniversalIdentifierByMetadataName,
      flatEntityMaps: allFlatEntityMaps,
      metadataName: action.metadataName,
      universalForeignKeyValues: universalFlatEntity,
    });

    const overrides = isDefined(universalFlatEntity.universalOverrides)
      ? fromUniversalOverridesToViewOverrides({
          universalOverrides: universalFlatEntity.universalOverrides,
          flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
        })
      : null;

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'view',
      });

    return {
      ...universalFlatEntity,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
      listPinnedFieldMetadataId,
      kanbanAggregateOperationFieldMetadataId,
      mainGroupByFieldMetadataId,
      objectMetadataId,
      overrides,
      id,
      applicationId: flatApplication.id,
      workspaceId,
      viewFieldIds: [],
      viewFieldGroupIds: [],
      viewGroupIds: [],
      viewFilterIds: [],
      viewFilterGroupIds: [],
      navigationMenuItemIds: [],
      viewSortIds: [],
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateViewAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateViewAction>,
  ): Promise<void> {
    return;
  }
}
