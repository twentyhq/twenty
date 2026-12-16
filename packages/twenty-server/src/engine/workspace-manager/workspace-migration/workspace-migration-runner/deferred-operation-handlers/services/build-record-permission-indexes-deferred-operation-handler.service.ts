import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { getDeferrableRecordPermissionIndexDefinitions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-deferrable-record-permission-index-definitions.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { DeferredWorkspaceOperationHandlerDecorator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/decorators/deferred-workspace-operation-handler.decorator';
import { type DeferredWorkspaceOperationHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/interfaces/deferred-workspace-operation-handler.interface';
import { type DeferredWorkspaceOperationOutcome } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-outcome.type';
import { type DeferredWorkspaceOperationExecutionArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-execution-args.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('build_recordPermissionIndexes')
export class BuildRecordPermissionIndexesDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'build_recordPermissionIndexes'> {
  readonly metadataNamesToLoad = ['objectMetadata' as const];

  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {}

  async execute({
    workspaceId,
    payload: { objectMetadataId },
    allFlatEntityMaps: { flatObjectMetadataMaps },
    attempt,
    queryRunner,
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'build_recordPermissionIndexes'>
  >): Promise<DeferredWorkspaceOperationOutcome> {
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityMaps: flatObjectMetadataMaps,
      flatEntityId: objectMetadataId,
    });

    if (!isDefined(flatObjectMetadata)) {
      return 'retryWithFreshMetadata';
    }

    const { schemaName, tableName } = getWorkspaceSchemaContextForMigration({
      workspaceId,
      objectMetadata: flatObjectMetadata,
    });

    for (const index of getDeferrableRecordPermissionIndexDefinitions({
      objectMetadata: flatObjectMetadata,
    })) {
      if (attempt > 1) {
        await this.workspaceSchemaManagerService.indexManager.dropIndex({
          queryRunner,
          schemaName,
          indexName: index.name,
          concurrently: true,
        });
      }

      await this.workspaceSchemaManagerService.indexManager.createIndex({
        queryRunner,
        schemaName,
        tableName,
        index,
        concurrently: true,
      });
    }

    return 'completed';
  }
}
