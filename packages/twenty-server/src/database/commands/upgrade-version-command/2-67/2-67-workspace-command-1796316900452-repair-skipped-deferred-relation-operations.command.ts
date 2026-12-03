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
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';
import { buildManyToOneForeignKeyDefinition } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/build-many-to-one-foreign-key-definition.util';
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

type NotValidForeignKey = JoinColumn & {
  foreignKeyName: string;
};

const findNotValidForeignKeys = async ({
  queryRunner,
  schemaName,
  tableNames,
}: {
  queryRunner: QueryRunner;
  schemaName: string;
  tableNames: string[];
}): Promise<NotValidForeignKey[]> => {
  if (!isNonEmptyArray(tableNames)) {
    return [];
  }

  return queryRunner.query(
    `SELECT "tableName", "attribute".attname AS "columnName",
            "foreignKey".conname AS "foreignKeyName"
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

const describeForeignKeyToValidate = ({
  tableName,
  foreignKeyName,
  expectedForeignKeyName,
}: Pick<NotValidForeignKey, 'tableName' | 'foreignKeyName'> & {
  expectedForeignKeyName: string;
}) =>
  foreignKeyName === expectedForeignKeyName
    ? `${tableName}.${foreignKeyName}`
    : `${tableName}.${foreignKeyName} renamed to ${expectedForeignKeyName}`;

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

    const schemaName = getWorkspaceSchemaName(workspaceId);
    const relationJoinColumns = [
      ...indexedRelationFlatFieldMetadatas.values(),
    ].flatMap((flatFieldMetadata) => {
      if (!isMorphOrRelationFlatFieldMetadata(flatFieldMetadata)) {
        return [];
      }

      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatObjectMetadataMaps,
        flatEntityId: flatFieldMetadata.objectMetadataId,
      });

      if (!isDefined(flatObjectMetadata)) {
        return [];
      }

      const flatTargetObjectMetadata = isDefined(
        flatFieldMetadata.relationTargetObjectMetadataId,
      )
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityMaps: flatObjectMetadataMaps,
            flatEntityId: flatFieldMetadata.relationTargetObjectMetadataId,
          })
        : undefined;

      if (!isDefined(flatTargetObjectMetadata)) {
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
    const relationJoinColumnByKey = new Map(
      relationJoinColumns.map((relationJoinColumn) => [
        computeJoinColumnKey(relationJoinColumn),
        relationJoinColumn,
      ]),
    );

    const queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      const missingIndexNames = await findMissingIndexNames({
        queryRunner,
        schemaName,
        indexNames: relationFlatIndexMetadatas.map(({ name }) => name),
      });
      const notValidForeignKeys = await findNotValidForeignKeys({
        queryRunner,
        schemaName,
        tableNames: [
          ...new Set(relationJoinColumns.map(({ tableName }) => tableName)),
        ],
      });

      const flatIndexMetadatasToBuild = relationFlatIndexMetadatas.filter(
        ({ name }) => missingIndexNames.has(name),
      );
      const foreignKeysToValidate = notValidForeignKeys.flatMap(
        (notValidForeignKey) => {
          const relationJoinColumn = relationJoinColumnByKey.get(
            computeJoinColumnKey(notValidForeignKey),
          );

          if (!isDefined(relationJoinColumn)) {
            return [];
          }

          return [
            {
              ...notValidForeignKey,
              flatFieldMetadata: relationJoinColumn.flatFieldMetadata,
              expectedForeignKeyName:
                this.workspaceSchemaManagerService.foreignKeyManager.computeForeignKeyName(
                  {
                    queryRunner,
                    schemaName,
                    foreignKey: buildManyToOneForeignKeyDefinition({
                      flatFieldMetadata: relationJoinColumn.flatFieldMetadata,
                      flatObjectMetadataMaps,
                      tableName: relationJoinColumn.tableName,
                    }),
                  },
                ),
            },
          ];
        },
      );
      const foreignKeysToRename = foreignKeysToValidate.filter(
        ({ foreignKeyName, expectedForeignKeyName }) =>
          foreignKeyName !== expectedForeignKeyName,
      );

      if (
        flatIndexMetadatasToBuild.length === 0 &&
        foreignKeysToValidate.length === 0
      ) {
        return;
      }

      const repairDescription = `${flatIndexMetadatasToBuild.length} missing relation index(es) and ${foreignKeysToValidate.length} not valid foreign key(s) in workspace ${workspaceId}`;

      if (options.dryRun) {
        const indexNamesToBuild =
          flatIndexMetadatasToBuild.map(({ name }) => name).join(', ') ||
          'no index';
        const foreignKeysToValidateDescription =
          foreignKeysToValidate.map(describeForeignKeyToValidate).join(', ') ||
          'no foreign key';

        this.logger.log(
          `[DRY RUN] Would queue the repair of ${repairDescription}: build ${indexNamesToBuild}; validate ${foreignKeysToValidateDescription}`,
        );

        return;
      }

      if (isNonEmptyArray(foreignKeysToRename)) {
        await queryRunner.query(`SET lock_timeout = '8s'`);

        try {
          for (const {
            tableName,
            foreignKeyName,
            expectedForeignKeyName,
          } of foreignKeysToRename) {
            await queryRunner.query(
              `ALTER TABLE ${escapeIdentifier(schemaName)}.${escapeIdentifier(tableName)} RENAME CONSTRAINT ${escapeIdentifier(foreignKeyName)} TO ${escapeIdentifier(expectedForeignKeyName)}`,
            );
          }
        } finally {
          await queryRunner.query('RESET lock_timeout');
        }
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
        ...foreignKeysToValidate.map(({ flatFieldMetadata }) => ({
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
