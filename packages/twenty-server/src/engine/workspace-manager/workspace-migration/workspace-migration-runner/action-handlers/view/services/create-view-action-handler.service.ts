import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateViewAction,
  UniversalCreateViewAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view/types/workspace-migration-view-action.type';
import { fromUniversalOverridesToViewOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view/services/utils/from-universal-overrides-to-view-overrides.util';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateViewActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'view',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateViewAction>): Promise<FlatCreateViewAction> {
    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const {
            calendarFieldMetadataId,
            calendarEndFieldMetadataId,
            listPinnedFieldMetadataId,
            kanbanAggregateOperationFieldMetadataId,
            mainGroupByFieldMetadataId,
            objectMetadataId,
          } = resolveUniversalRelationIdentifiersToIds({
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
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v4(),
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
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateViewAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateViewAction>,
  ): Promise<void> {
    return;
  }
}
