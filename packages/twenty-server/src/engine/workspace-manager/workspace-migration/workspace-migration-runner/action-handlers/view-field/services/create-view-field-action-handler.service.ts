import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';
import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateViewFieldAction,
  UniversalCreateViewFieldAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field/types/workspace-migration-view-field-action.type';
import { fromUniversalOverridesToViewFieldOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view-field/services/utils/from-universal-overrides-to-view-field-overrides.util';
import { fromUniversalRelationScopeToViewFieldRelationScope } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view-field/services/utils/from-universal-relation-scope-to-view-field-relation-scope.util';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateViewFieldActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'viewField',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateViewFieldAction>): Promise<FlatCreateViewFieldAction> {
    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'viewField',
      });

    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const {
            fieldMetadataId,
            viewId,
            viewFieldGroupId,
            relationTargetFieldMetadataId,
          } = resolveUniversalRelationIdentifiersToIds({
            flatEntityMaps: allFlatEntityMaps,
            metadataName: action.metadataName,
            universalForeignKeyValues: universalFlatEntity,
          });

          const overrides = isDefined(universalFlatEntity.universalOverrides)
            ? fromUniversalOverridesToViewFieldOverrides({
                universalOverrides: universalFlatEntity.universalOverrides,
                flatViewFieldGroupMaps:
                  allFlatEntityMaps.flatViewFieldGroupMaps,
              })
            : null;

          const relationScope = isDefined(
            universalFlatEntity.universalRelationScope,
          )
            ? fromUniversalRelationScopeToViewFieldRelationScope({
                universalRelationScope:
                  universalFlatEntity.universalRelationScope,
                flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
              })
            : null;

          return {
            ...universalFlatEntity,
            fieldMetadataId,
            viewId,
            viewFieldGroupId,
            relationTargetFieldMetadataId,
            overrides,
            relationScope,
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v4(),
            applicationId: flatApplication.id,
            workspaceId,
            ...emptyUniversalForeignKeyAggregators,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFieldAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFieldAction>,
  ): Promise<void> {
    return;
  }
}
