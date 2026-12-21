import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { getStandardFlatEntitiesToCreateOrThrow } from 'src/database/commands/upgrade-version-command/2-10/utils/get-standard-flat-entities-to-create-or-throw.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import {
  WorkspaceSchemaManagerException,
  WorkspaceSchemaManagerExceptionCode,
} from 'src/engine/twenty-orm/workspace-schema-manager/exceptions/workspace-schema-manager.exception';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';
import { createIndexInWorkspaceSchema } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/index-action-handler.utils';

const INDEX_BUILD_TIMEOUT_MS = 60 * 60 * 1000;

@RegisteredWorkspaceCommand('2.75.0', 1797874971515)
@Command({
  name: 'upgrade:2-75:index-participant-handles',
  description:
    'Index case-insensitive message and calendar participant handles',
})
export class IndexParticipantHandlesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly migrationService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    dataSource,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (!isDefined(dataSource)) {
      return;
    }

    if (dataSource.options.type !== 'postgres') {
      throw new WorkspaceSchemaManagerException(
        'Concurrent index builds require PostgreSQL',
        WorkspaceSchemaManagerExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    const { flatObjectMetadataMaps, flatIndexMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatIndexMaps',
      ]);

    const missingIndexIds = [
      STANDARD_OBJECTS.messageParticipant,
      STANDARD_OBJECTS.calendarEventParticipant,
    ]
      .filter(({ universalIdentifier }) =>
        isDefined(
          flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier],
        ),
      )
      .map(({ indexes }) => indexes.lowerHandleIndex.universalIdentifier)
      .filter((id) => !isDefined(flatIndexMaps.byUniversalIdentifier[id]));

    if (!isNonEmptyArray(missingIndexIds)) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Would build ${missingIndexIds.length} participant handle indexes for workspace ${workspaceId}`,
      );

      return;
    }

    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const { allFlatEntityMaps: standard } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: new Date().toISOString(),
        workspaceId,
        twentyStandardApplicationId: twentyStandardFlatApplication.id,
      });
    const indexes = getStandardFlatEntitiesToCreateOrThrow<FlatIndexMetadata>({
      standardFlatEntityMaps: standard.flatIndexMaps,
      existingFlatEntityMaps: flatIndexMaps,
      universalIdentifiers: missingIndexIds,
    });

    // Large index builds can outlast the core pool's client-side query timeout.
    const indexDataSource = await new DataSource({
      ...dataSource.options,
      entities: [],
      migrations: [],
      subscribers: [],
      poolSize: 1,
      extra: {
        ...dataSource.options.extra,
        query_timeout: undefined,
        statement_timeout: INDEX_BUILD_TIMEOUT_MS,
      },
    }).initialize();
    const queryRunner = indexDataSource.createQueryRunner();

    try {
      for (const index of indexes) {
        const flatObjectMetadata = findFlatEntityByUniversalIdentifierOrThrow({
          flatEntityMaps: flatObjectMetadataMaps,
          universalIdentifier: index.objectMetadataUniversalIdentifier,
        });

        const { schemaName, tableName } = getWorkspaceSchemaContextForMigration({
          workspaceId,
          objectMetadata: flatObjectMetadata,
        });

        // IF NOT EXISTS would keep an invalid index left by an interrupted build.
        const invalidIndexes: { indexrelid: number }[] =
          await queryRunner.query(
            `SELECT indexrelid FROM pg_index
           WHERE indexrelid = to_regclass(format('%I.%I', $1::text, $2::text))
             AND NOT indisvalid`,
            [schemaName, index.name],
          );

        if (isNonEmptyArray(invalidIndexes)) {
          await this.workspaceSchemaManagerService.indexManager.dropIndex({
            queryRunner,
            schemaName,
            indexName: index.name,
            concurrently: true,
          });
        }

        await createIndexInWorkspaceSchema({
          flatIndexMetadata: index,
          flatObjectMetadata,
          flatFieldMetadataMaps: standard.flatFieldMetadataMaps,
          workspaceSchemaManagerService: this.workspaceSchemaManagerService,
          queryRunner,
          workspaceId,
          concurrently: true,
        });

        // Column-only ANALYZE skips the expression statistics used by rematching.
        await queryRunner.query(
          `ANALYZE ${escapeIdentifier(schemaName)}.${escapeIdentifier(tableName)}`,
        );
      }
    } finally {
      await queryRunner.release();
      await indexDataSource.destroy();
    }

    // Register only after both builds succeed. A retry can reuse an already valid index.
    const result =
      await this.migrationService.validateBuildAndRunLegacyWorkspaceMigration({
        workspaceId,
        applicationUniversalIdentifier:
          twentyStandardFlatApplication.universalIdentifier,
        shouldDeferActions: false,
        isSystemBuild: true,
        allFlatEntityOperationByMetadataName: {
          index: {
            flatEntityToCreate: indexes,
            flatEntityToDelete: [],
            flatEntityToUpdate: [],
          },
        },
      });

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(result);
    }
  }
}
