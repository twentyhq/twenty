import { Injectable } from '@nestjs/common';

import { v7 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateTriggerAction,
  UniversalCreateTriggerAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/trigger/types/workspace-migration-trigger-action.type';
import { fromUniversalTriggerSettingsToTriggerSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/trigger/services/utils/from-universal-trigger-settings-to-trigger-settings.util';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateTriggerActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'trigger',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateTriggerAction>): Promise<FlatCreateTriggerAction> {
    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'trigger',
      });

    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const { logicFunctionId, agentId, workflowId } =
            resolveUniversalRelationIdentifiersToIds({
              flatEntityMaps: allFlatEntityMaps,
              metadataName: action.metadataName,
              universalForeignKeyValues: universalFlatEntity,
              preallocatedIdByUniversalIdentifierByMetadataName,
            });

          return {
            ...universalFlatEntity,
            logicFunctionId,
            agentId,
            workflowId,
            settings: fromUniversalTriggerSettingsToTriggerSettings({
              universalSettings: universalFlatEntity.universalSettings,
              flatObjectMetadataMaps: allFlatEntityMaps.flatObjectMetadataMaps,
              flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
            }),
            applicationId: flatApplication.id,
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v7(),
            workspaceId,
            ...emptyUniversalForeignKeyAggregators,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateTriggerAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateTriggerAction>,
  ): Promise<void> {
    return;
  }
}
