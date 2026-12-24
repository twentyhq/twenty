import { Command } from 'nest-commander';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import {
  buildTargetIndexReplacements,
  type TargetIndexReplacement,
} from 'src/database/commands/upgrade-version-command/2-76/utils/build-target-index-replacements.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import {
  WorkspaceSchemaManagerException,
  WorkspaceSchemaManagerExceptionCode,
} from 'src/engine/twenty-orm/workspace-schema-manager/exceptions/workspace-schema-manager.exception';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// Below this size the migration rebuilds the indexes in its own transaction,
// which is quicker than the waits of a concurrent build.
const CONCURRENT_INDEX_BUILD_MIN_TABLE_SIZE_IN_BYTES = 1024 * 1024;

@RegisteredWorkspaceCommand('2.76.0', 1798116508216)
@Command({
  name: 'upgrade:2-76:exclude-unset-targets-from-target-indexes',
  description: doNotTranslate(
    'Replace the indexes on person, company and opportunity targets with partial indexes on the rows that set the target',
  ),
})
export class ExcludeUnsetTargetsFromTargetIndexesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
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
      this.logger.log(`No data source for workspace ${workspaceId}, skipping`);

      return;
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps, flatIndexMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'flatIndexMaps',
      ]);

    const targetIndexReplacements = buildTargetIndexReplacements({
      workspaceId,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
    });

    if (targetIndexReplacements.length === 0) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Would replace ${targetIndexReplacements.length} target index(es) for workspace ${workspaceId}`,
      );

      return;
    }

    await this.replaceIndexesOfLargeTablesConcurrently({
      workspaceId,
      dataSource,
      targetIndexReplacements,
    });

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION.universalIdentifier,
          workspaceId,
          allFlatEntityOperationByMetadataName: {
            index: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: targetIndexReplacements.map(
                ({ replacementFlatIndexMetadata }) =>
                  replacementFlatIndexMetadata,
              ),
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        doNotTranslate(
          `Failed to replace target indexes for workspace ${workspaceId}`,
        ),
      );
    }

    this.logger.log(
      `Replaced ${targetIndexReplacements.length} target index(es) for workspace ${workspaceId}`,
    );
  }

  // Leaves the migration nothing to build or drop on these tables, so it
  // only takes a short lock on them.
  private async replaceIndexesOfLargeTablesConcurrently({
    workspaceId,
    dataSource,
    targetIndexReplacements,
  }: {
    workspaceId: string;
    dataSource: DataSource;
    targetIndexReplacements: TargetIndexReplacement[];
  }): Promise<void> {
    const schemaName = getWorkspaceSchemaName(workspaceId);
    const largeTables: { tableName: string }[] = await dataSource.query(
      `SELECT "tableName"
         FROM unnest($2::text[]) AS "tableName"
        WHERE pg_relation_size(to_regclass(format('%I.%I', $1::text, "tableName"))) >= $3`,
      [
        schemaName,
        [...new Set(targetIndexReplacements.map(({ tableName }) => tableName))],
        CONCURRENT_INDEX_BUILD_MIN_TABLE_SIZE_IN_BYTES,
      ],
    );
    const largeTableNames = new Set(
      largeTables.map(({ tableName }) => tableName),
    );
    const indexReplacementsOfLargeTables = targetIndexReplacements.filter(
      ({ tableName }) => largeTableNames.has(tableName),
    );

    if (indexReplacementsOfLargeTables.length === 0) {
      return;
    }

    if (dataSource.options.type !== 'postgres') {
      throw new WorkspaceSchemaManagerException(
        `Concurrent index builds need a postgres datasource, got ${dataSource.options.type}`,
        WorkspaceSchemaManagerExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    const indexBuildDataSource = await new DataSource({
      ...dataSource.options,
      entities: [],
      migrations: [],
      subscribers: [],
      poolSize: 1,
      extra: {
        ...dataSource.options.extra,
        query_timeout: undefined,
        statement_timeout: undefined,
      },
    }).initialize();

    try {
      const queryRunner = indexBuildDataSource.createQueryRunner();

      await queryRunner.connect();

      // An interrupted concurrent build leaves an invalid index behind.
      const invalidIndexes: { name: string }[] = await queryRunner.query(
        `SELECT c.relname AS name
         FROM pg_index i
         JOIN pg_class c ON c.oid = i.indexrelid
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = $1 AND c.relname = ANY($2) AND NOT i.indisvalid`,
        [
          schemaName,
          indexReplacementsOfLargeTables.map(
            ({ replacementFlatIndexMetadata }) =>
              replacementFlatIndexMetadata.name,
          ),
        ],
      );

      for (const { name } of invalidIndexes) {
        await this.workspaceSchemaManagerService.indexManager.dropIndex({
          queryRunner,
          schemaName,
          indexName: name,
        });
      }

      for (const {
        replacementFlatIndexMetadata,
        tableName,
        columns,
      } of indexReplacementsOfLargeTables) {
        await this.workspaceSchemaManagerService.indexManager.createIndex({
          queryRunner,
          schemaName,
          tableName,
          index: {
            name: replacementFlatIndexMetadata.name,
            columns,
            isUnique: replacementFlatIndexMetadata.isUnique,
            type: replacementFlatIndexMetadata.indexType,
            where: replacementFlatIndexMetadata.indexWhereClause ?? undefined,
          },
          concurrently: true,
        });
      }

      for (const {
        currentFlatIndexMetadata,
      } of indexReplacementsOfLargeTables) {
        await this.workspaceSchemaManagerService.indexManager.dropIndex({
          queryRunner,
          schemaName,
          indexName: currentFlatIndexMetadata.name,
          concurrently: true,
        });
      }
    } finally {
      await indexBuildDataSource.destroy();
    }
  }
}
