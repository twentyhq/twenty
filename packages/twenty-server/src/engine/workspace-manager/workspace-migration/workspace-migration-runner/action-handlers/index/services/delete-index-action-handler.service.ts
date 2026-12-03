import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import {
  type FlatDeleteIndexAction,
  type UniversalDeleteIndexAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/index/types/workspace-migration-index-action.type';
import {
  deleteIndexMetadata,
  dropIndexFromWorkspaceSchema,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/index-action-handler.utils';
import {
  type WorkspaceMigrationActionRunnerArgs,
  type WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteIndexActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'index',
) {
  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteIndexAction>,
  ): Promise<FlatDeleteIndexAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteIndexAction>,
  ): Promise<void> {
    const { flatActions, queryRunner, workspaceId } = context;

    for (const flatAction of flatActions) {
      await deleteIndexMetadata({
        entityId: flatAction.entityId,
        queryRunner,
        workspaceId,
      });
    }
  }

  async executeForWorkspaceSchema(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteIndexAction>,
  ): Promise<void> {
    const {
      flatActions,
      allFlatEntityMaps: { flatIndexMaps },
      queryRunner,
      workspaceId,
    } = context;

    for (const flatAction of flatActions) {
      const flatIndexMetadataToDelete =
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: flatAction.entityId,
          flatEntityMaps: flatIndexMaps,
        });

      const schemaName = getWorkspaceSchemaName(workspaceId);

      await dropIndexFromWorkspaceSchema({
        indexName: flatIndexMetadataToDelete.name,
        workspaceSchemaManagerService: this.workspaceSchemaManagerService,
        queryRunner,
        schemaName,
      });
    }
  }
}
