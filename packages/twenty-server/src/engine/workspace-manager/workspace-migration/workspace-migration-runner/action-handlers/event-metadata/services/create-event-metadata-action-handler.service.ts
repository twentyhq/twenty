import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import {
  FlatCreateEventMetadataAction,
  UniversalCreateEventMetadataAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/event-metadata/types/workspace-migration-event-metadata-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateEventMetadataActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'eventMetadata',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateEventMetadataAction>): Promise<FlatCreateEventMetadataAction> {
    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const emptyUniversalForeignKeyAggregators =
            getUniversalFlatEntityEmptyForeignKeyAggregators({
              metadataName: 'eventMetadata',
            });

          return {
            ...universalFlatEntity,
            applicationId: flatApplication.id,
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v4(),
            workspaceId,
            ...emptyUniversalForeignKeyAggregators,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateEventMetadataAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateEventMetadataAction>,
  ): Promise<void> {
    return;
  }
}
