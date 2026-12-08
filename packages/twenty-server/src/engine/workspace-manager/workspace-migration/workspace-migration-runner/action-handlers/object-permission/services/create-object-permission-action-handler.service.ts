import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';

import {
  FlatCreateObjectPermissionAction,
  UniversalCreateObjectPermissionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object-permission/types/workspace-migration-object-permission-action.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';

@Injectable()
export class CreateObjectPermissionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'objectPermission',
) {
  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateObjectPermissionAction>): Promise<FlatCreateObjectPermissionAction> {
    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const { roleId, objectMetadataId } =
            resolveUniversalRelationIdentifiersToIds({
              flatEntityMaps: allFlatEntityMaps,
              metadataName: action.metadataName,
              universalForeignKeyValues: universalFlatEntity,
            });

          return {
            ...universalFlatEntity,
            roleId,
            objectMetadataId,
            applicationId: flatApplication.id,
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v4(),
            workspaceId,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectPermissionAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectPermissionAction>,
  ): Promise<void> {
    return;
  }
}
