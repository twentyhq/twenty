import groupBy from 'lodash.groupby';
import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';
import { isIndexCreationDeferrable } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/is-index-creation-deferrable.util';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';

@RegisteredWorkspaceCommand('2.67.0', 1796321064164)
@Command({
  name: 'upgrade:2-67:repair-skipped-deferred-relation-operations',
  description:
    'Queue the build of missing many-to-one relation indexes and validate the foreign keys left NOT VALID on their tables, which deferred operations skipped on a stale metadata cache',
})
export class RepairSkippedDeferredRelationOperationsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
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

    const { flatIndexMaps, flatFieldMetadataMaps, flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatIndexMaps',
        'flatFieldMetadataMaps',
        'flatObjectMetadataMaps',
      ]);

    const relationFlatIndexMetadatas = Object.values(
      flatIndexMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter((flatIndexMetadata) =>
        isIndexCreationDeferrable({
          flatIndexMetadata,
          indexedFlatFieldMetadatas: findManyFlatEntityByIdInFlatEntityMaps({
            flatEntityMaps: flatFieldMetadataMaps,
            flatEntityIds: flatIndexMetadata.flatIndexFieldMetadatas.map(
              ({ fieldMetadataId }) => fieldMetadataId,
            ),
          }),
        }),
      );
    const relationTableNames = [
      ...new Set(
        relationFlatIndexMetadatas
          .map(({ objectMetadataId }) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityMaps: flatObjectMetadataMaps,
              flatEntityId: objectMetadataId,
            }),
          )
          .filter(isDefined)
          .map(computeObjectTargetTable),
      ),
    ];

    const schemaName = getWorkspaceSchemaName(workspaceId);
    const queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      const missingIndexRows: { indexName: string }[] = await queryRunner.query(
        `SELECT "indexName"
           FROM unnest($2::text[]) AS "indexName"
          WHERE to_regclass(format('%I.%I', $1::text, "indexName")) IS NULL`,
        [schemaName, relationFlatIndexMetadatas.map(({ name }) => name)],
      );
      const notValidForeignKeys: {
        tableName: string;
        foreignKeyName: string;
      }[] = await queryRunner.query(
        `SELECT "tableName", "foreignKey".conname AS "foreignKeyName"
           FROM unnest($2::text[]) AS "tableName"
           JOIN pg_constraint AS "foreignKey"
             ON "foreignKey".conrelid = to_regclass(format('%I.%I', $1::text, "tableName"))
          WHERE "foreignKey".contype = 'f'
            AND NOT "foreignKey".convalidated`,
        [schemaName, relationTableNames],
      );

      const missingIndexNames = new Set(
        missingIndexRows.map(({ indexName }) => indexName),
      );
      const flatIndexMetadatasToBuild = relationFlatIndexMetadatas.filter(
        ({ name }) => missingIndexNames.has(name),
      );

      if (
        flatIndexMetadatasToBuild.length === 0 &&
        notValidForeignKeys.length === 0
      ) {
        return;
      }

      this.logger.log(
        `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: building indexes [${flatIndexMetadatasToBuild.map(({ name }) => name).join(', ')}], validating foreign keys [${notValidForeignKeys.map(({ tableName, foreignKeyName }) => `${tableName}.${foreignKeyName}`).join(', ')}]`,
      );

      if (options.dryRun) {
        return;
      }

      for (const [
        applicationUniversalIdentifier,
        applicationFlatIndexMetadatas,
      ] of Object.entries(
        groupBy(
          flatIndexMetadatasToBuild,
          ({ applicationUniversalIdentifier }) =>
            applicationUniversalIdentifier,
        ),
      )) {
        await this.deferredWorkspaceOperationRunnerService.persist({
          deferredOperations: applicationFlatIndexMetadatas.map(({ id }) => ({
            name: 'build_index' as const,
            payload: { indexMetadataId: id },
          })),
          workspaceId,
          applicationUniversalIdentifier,
          queryRunner,
        });
      }

      if (flatIndexMetadatasToBuild.length > 0) {
        await this.deferredWorkspaceOperationRunnerService.enqueue(workspaceId);
      }

      if (
        notValidForeignKeys.length === 0 ||
        dataSource.options.type !== 'postgres'
      ) {
        return;
      }

      // A validation scans the table and can outlast the core pool's query timeout
      const validationDataSource = await new DataSource({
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
        await validationDataSource.query(`SET lock_timeout = '8s'`);

        for (const { tableName, foreignKeyName } of notValidForeignKeys) {
          await validationDataSource.query(
            `ALTER TABLE ${escapeIdentifier(schemaName)}.${escapeIdentifier(tableName)} VALIDATE CONSTRAINT ${escapeIdentifier(foreignKeyName)}`,
          );
        }
      } finally {
        await validationDataSource.destroy();
      }
    } finally {
      await queryRunner.release();
    }
  }
}
