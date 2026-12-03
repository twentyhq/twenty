import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type QueryRunner } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { isIndexCreationDeferrable } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/is-index-creation-deferrable.util';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';
import { InFlightDeferredWorkspaceOperationsService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/in-flight-deferred-workspace-operations.service';
import { type DeferredWorkspaceOperation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

const findMissingIndexNames = async ({
  queryRunner,
  schemaName,
  indexNames,
}: {
  queryRunner: QueryRunner;
  schemaName: string;
  indexNames: string[];
}): Promise<Set<string>> => {
  if (!isNonEmptyArray(indexNames)) {
    return new Set();
  }

  const missingIndexRows: { indexName: string }[] = await queryRunner.query(
    `SELECT "indexName"
       FROM unnest($2::text[]) AS "indexName"
      WHERE to_regclass(format('%I.%I', $1::text, "indexName")) IS NULL`,
    [schemaName, indexNames],
  );

  return new Set(missingIndexRows.map(({ indexName }) => indexName));
};

type JoinColumn = {
  tableName: string;
  columnName: string;
};

const computeJoinColumnKey = ({ tableName, columnName }: JoinColumn) =>
  `${tableName}.${columnName}`;

const findNotValidForeignKeyJoinColumns = async ({
  queryRunner,
  schemaName,
  tableNames,
}: {
  queryRunner: QueryRunner;
  schemaName: string;
  tableNames: string[];
}): Promise<JoinColumn[]> => {
  if (!isNonEmptyArray(tableNames)) {
    return [];
  }

  return queryRunner.query(
    `SELECT "tableName", "attribute".attname AS "columnName"
         FROM unnest($2::text[]) AS "tableName"
         JOIN pg_constraint AS "foreignKey"
           ON "foreignKey".conrelid = to_regclass(format('%I.%I', $1::text, "tableName"))
         JOIN pg_attribute AS "attribute"
           ON "attribute".attrelid = "foreignKey".conrelid
          AND "attribute".attnum = "foreignKey".conkey[1]
        WHERE "foreignKey".contype = 'f'
          AND NOT "foreignKey".convalidated`,
    [schemaName, tableNames],
  );
};

@RegisteredWorkspaceCommand('2.67.0', 1796316900452)
@Command({
  name: 'upgrade:2-67:repair-skipped-deferred-relation-operations',
  description:
    'Queue the index builds and foreign key validations of many-to-one relations that deferred operations skipped on a stale metadata cache',
})
export class RepairSkippedDeferredRelationOperationsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
    private readonly inFlightDeferredWorkspaceOperationsService: InFlightDeferredWorkspaceOperationsService,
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

    if (
      await this.inFlightDeferredWorkspaceOperationsService.hasSchemaAffectingOperationsInProgress(
        workspaceId,
      )
    ) {
      this.logger.warn(
        `Skipping workspace ${workspaceId}: deferred schema operations are still in progress`,
      );

      return;
    }

    const { flatIndexMaps, flatFieldMetadataMaps, flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatIndexMaps',
        'flatFieldMetadataMaps',
        'flatObjectMetadataMaps',
      ]);

    const relationFlatIndexMetadatas: FlatIndexMetadata[] = [];
    const indexedRelationFlatFieldMetadatas = new Map<
      string,
      FlatFieldMetadata
    >();

    for (const flatIndexMetadata of Object.values(
      flatIndexMaps.byUniversalIdentifier,
    ).filter(isDefined)) {
      const indexedFlatFieldMetadatas = findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityIds: flatIndexMetadata.flatIndexFieldMetadatas.map(
          ({ fieldMetadataId }) => fieldMetadataId,
        ),
      });

      if (
        !isIndexCreationDeferrable({
          flatIndexMetadata,
          indexedFlatFieldMetadatas,
        })
      ) {
        continue;
      }

      relationFlatIndexMetadatas.push(flatIndexMetadata);

      for (const indexedFlatFieldMetadata of indexedFlatFieldMetadatas) {
        indexedRelationFlatFieldMetadatas.set(
          indexedFlatFieldMetadata.id,
          indexedFlatFieldMetadata,
        );
      }
    }

    const relationJoinColumns = [
      ...indexedRelationFlatFieldMetadatas.values(),
    ].flatMap((flatFieldMetadata) => {
      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatObjectMetadataMaps,
        flatEntityId: flatFieldMetadata.objectMetadataId,
      });

      if (!isDefined(flatObjectMetadata)) {
        return [];
      }

      return [
        {
          tableName: computeObjectTargetTable(flatObjectMetadata),
          columnName: computeMorphOrRelationFieldJoinColumnName({
            name: flatFieldMetadata.name,
          }),
          flatFieldMetadata,
        },
      ];
    });
    const relationFlatFieldMetadataByJoinColumnKey = new Map(
      relationJoinColumns.map((relationJoinColumn) => [
        computeJoinColumnKey(relationJoinColumn),
        relationJoinColumn.flatFieldMetadata,
      ]),
    );

    const schemaName = getWorkspaceSchemaName(workspaceId);
    const queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      const missingIndexNames = await findMissingIndexNames({
        queryRunner,
        schemaName,
        indexNames: relationFlatIndexMetadatas.map(({ name }) => name),
      });
      const notValidForeignKeyJoinColumns =
        await findNotValidForeignKeyJoinColumns({
          queryRunner,
          schemaName,
          tableNames: [
            ...new Set(relationJoinColumns.map(({ tableName }) => tableName)),
          ],
        });

      const flatIndexMetadatasToBuild = relationFlatIndexMetadatas.filter(
        ({ name }) => missingIndexNames.has(name),
      );
      const flatFieldMetadatasToValidate = notValidForeignKeyJoinColumns
        .map((joinColumn) =>
          relationFlatFieldMetadataByJoinColumnKey.get(
            computeJoinColumnKey(joinColumn),
          ),
        )
        .filter(isDefined);

      if (
        flatIndexMetadatasToBuild.length === 0 &&
        flatFieldMetadatasToValidate.length === 0
      ) {
        return;
      }

      const repairDescription = `${flatIndexMetadatasToBuild.length} missing relation index(es) and ${flatFieldMetadatasToValidate.length} not valid foreign key(s) in workspace ${workspaceId}`;

      if (options.dryRun) {
        this.logger.log(
          `[DRY RUN] Would queue the repair of ${repairDescription}`,
        );

        return;
      }

      const deferredOperationsToPersist: {
        applicationUniversalIdentifier: string;
        deferredOperation: DeferredWorkspaceOperation;
      }[] = [
        ...flatIndexMetadatasToBuild.map((flatIndexMetadata) => ({
          applicationUniversalIdentifier:
            flatIndexMetadata.applicationUniversalIdentifier,
          deferredOperation: {
            name: 'build_index' as const,
            payload: { indexMetadataId: flatIndexMetadata.id },
          },
        })),
        ...flatFieldMetadatasToValidate.map((flatFieldMetadata) => ({
          applicationUniversalIdentifier:
            flatFieldMetadata.applicationUniversalIdentifier,
          deferredOperation: {
            name: 'validate_foreignKey' as const,
            payload: { fieldMetadataId: flatFieldMetadata.id },
          },
        })),
      ];

      for (const applicationUniversalIdentifier of new Set(
        deferredOperationsToPersist.map(
          ({ applicationUniversalIdentifier }) =>
            applicationUniversalIdentifier,
        ),
      )) {
        await this.deferredWorkspaceOperationRunnerService.persist({
          deferredOperations: deferredOperationsToPersist
            .filter(
              (deferredOperationToPersist) =>
                deferredOperationToPersist.applicationUniversalIdentifier ===
                applicationUniversalIdentifier,
            )
            .map(({ deferredOperation }) => deferredOperation),
          workspaceId,
          applicationUniversalIdentifier,
          queryRunner,
        });
      }

      await this.deferredWorkspaceOperationRunnerService.enqueue(workspaceId);

      this.logger.log(`Queued the repair of ${repairDescription}`);
    } finally {
      await queryRunner.release();
    }
  }
}
