import { Injectable, Logger } from '@nestjs/common';

import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { type InboxRenameFlatEntitiesToUpdate } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entities-to-update.type';
import { type InboxIndexRename } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-index-renames.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names.util';
import { IndexMetadataEntity } from 'src/engine/metadata-modules/index-metadata/index-metadata.entity';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

@Injectable()
export class InboxRenameMigrationService {
  private readonly logger = new Logger(InboxRenameMigrationService.name);

  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async updateFlatEntitiesAsApplicationOrThrow({
    workspaceId,
    applicationUniversalIdentifier,
    flatEntitiesToUpdate,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    flatEntitiesToUpdate: InboxRenameFlatEntitiesToUpdate;
  }): Promise<void> {
    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          isSystemBuild: true,
          workspaceId,
          applicationUniversalIdentifier,
          allFlatEntityOperationByMetadataName: {
            objectMetadata: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatEntitiesToUpdate.objectMetadata,
            },
            fieldMetadata: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatEntitiesToUpdate.fieldMetadata,
            },
            commandMenuItem: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatEntitiesToUpdate.commandMenuItem,
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(result);
    }
  }

  async applyInboxIndexRenames({
    dataSource,
    workspaceId,
    inboxIndexRenames,
  }: {
    dataSource: DataSource;
    workspaceId: string;
    inboxIndexRenames: InboxIndexRename[];
  }): Promise<void> {
    const schemaName = getWorkspaceSchemaName(workspaceId);

    await dataSource.transaction(async (entityManager) => {
      const queryRunner = entityManager.queryRunner;

      assertIsDefinedOrThrow(queryRunner);

      for (const { indexMetadataId, fromName, toName } of inboxIndexRenames) {
        const [{ isIndexPresent }] = await queryRunner.query(
          `SELECT EXISTS (SELECT 1 FROM pg_class WHERE oid = to_regclass($1) AND relkind IN ('i', 'I')) AS "isIndexPresent"`,
          [`${escapeIdentifier(schemaName)}.${escapeIdentifier(fromName)}`],
        );

        // Some workspaces have index metadata whose index was never created; rename the metadata only
        if (isIndexPresent) {
          await this.workspaceSchemaManagerService.indexManager.renameIndexWithoutRebuild(
            {
              queryRunner,
              schemaName,
              fromIndexName: fromName,
              toIndexName: toName,
            },
          );
        } else {
          this.logger.warn(
            `Index ${fromName} is missing in workspace ${workspaceId}, renaming its metadata only`,
          );
        }

        await entityManager
          .getRepository(IndexMetadataEntity)
          .update({ id: indexMetadataId, workspaceId }, { name: toName });
      }
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      ...new Set(
        ['index' as const, ...getMetadataRelatedMetadataNames('index')].map(
          getMetadataFlatEntityMapsKey,
        ),
      ),
    ]);
  }
}
