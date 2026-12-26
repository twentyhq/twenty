import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type ExcludeUnsetTargetsFromTargetIndexesCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798205852481-exclude-unset-targets-from-target-indexes.command';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const TARGET_OBJECT_NAME = 'noteTarget';
const PARENT_COLUMN_NAME = 'noteId';
const TARGET_COLUMN_NAME_PATTERN = /"(target(?:Person|Company|Opportunity)Id)"/;

type IndexMetadataRow = {
  id: string;
  name: string;
  universalIdentifier: string;
  isUnique: boolean;
  indexWhereClause: string | null;
};

describe('2-76 workspace command - exclude unset targets from target indexes (integration)', () => {
  let command: ExcludeUnsetTargetsFromTargetIndexesCommand;

  const runOnWorkspace = (options: { dryRun?: boolean } = {}) =>
    command.runOnWorkspace({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options,
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    });

  const findTargetIndexMetadatas = (): Promise<IndexMetadataRow[]> =>
    global.testDataSource.query(
      `SELECT "indexMetadata".id, "indexMetadata".name,
              "indexMetadata"."universalIdentifier", "indexMetadata"."isUnique",
              "indexMetadata"."indexWhereClause"
         FROM core."indexMetadata" "indexMetadata"
         JOIN core."objectMetadata" "objectMetadata"
           ON "objectMetadata".id = "indexMetadata"."objectMetadataId"
        WHERE "indexMetadata"."workspaceId" = $1
          AND "objectMetadata"."nameSingular" = $2
          AND "indexMetadata"."indexWhereClause" LIKE '%IS NOT NULL'
        ORDER BY "indexMetadata"."universalIdentifier"`,
      [SEED_APPLE_WORKSPACE_ID, TARGET_OBJECT_NAME],
    );

  const findPhysicalIndexDefinition = async (
    indexName: string,
  ): Promise<string | undefined> => {
    const [index] = await global.testDataSource.query(
      `SELECT indexdef AS definition FROM pg_indexes
        WHERE schemaname = $1 AND indexname = $2`,
      [SCHEMA, indexName],
    );

    return index?.definition;
  };

  const turnTargetIndexesIntoLegacyIndexes = async (
    targetIndexMetadatas: IndexMetadataRow[],
  ): Promise<string[]> => {
    const legacyIndexNames: string[] = [];

    for (const [
      position,
      targetIndexMetadata,
    ] of targetIndexMetadatas.entries()) {
      const legacyIndexName = `IDX_legacy_target_${position}`;
      const targetColumnName = TARGET_COLUMN_NAME_PATTERN.exec(
        targetIndexMetadata.indexWhereClause ?? '',
      )?.[1];

      await global.testDataSource.query(
        `DROP INDEX "${SCHEMA}"."${targetIndexMetadata.name}"`,
      );
      await global.testDataSource.query(
        targetIndexMetadata.isUnique
          ? `CREATE UNIQUE INDEX "${legacyIndexName}" ON "${SCHEMA}"."${TARGET_OBJECT_NAME}" ("${PARENT_COLUMN_NAME}", "${targetColumnName}") WHERE "deletedAt" IS NULL`
          : `CREATE INDEX "${legacyIndexName}" ON "${SCHEMA}"."${TARGET_OBJECT_NAME}" ("${targetColumnName}")`,
      );
      await global.testDataSource.query(
        `UPDATE core."indexMetadata" SET name = $1, "indexWhereClause" = $2 WHERE id = $3`,
        [
          legacyIndexName,
          targetIndexMetadata.isUnique ? '"deletedAt" IS NULL' : null,
          targetIndexMetadata.id,
        ],
      );
      legacyIndexNames.push(legacyIndexName);
    }

    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      ...new Set(
        ['index' as const, ...getMetadataRelatedMetadataNames('index')].map(
          getMetadataFlatEntityMapsKey,
        ),
      ),
    ]);

    return legacyIndexNames;
  };

  beforeAll(() => {
    command =
      getAppProviderByClassName<ExcludeUnsetTargetsFromTargetIndexesCommand>(
        'ExcludeUnsetTargetsFromTargetIndexesCommand',
      );
  });

  it('rebuilds legacy target indexes as indexes on the rows that set the target', async () => {
    const targetIndexMetadatas = await findTargetIndexMetadatas();

    expect(targetIndexMetadatas).toHaveLength(6);

    const legacyIndexNames =
      await turnTargetIndexesIntoLegacyIndexes(targetIndexMetadatas);

    expect(await findTargetIndexMetadatas()).toEqual([]);

    await runOnWorkspace({ dryRun: true });

    for (const legacyIndexName of legacyIndexNames) {
      expect(await findPhysicalIndexDefinition(legacyIndexName)).toBeDefined();
    }

    await runOnWorkspace();
    await runOnWorkspace();

    for (const legacyIndexName of legacyIndexNames) {
      expect(
        await findPhysicalIndexDefinition(legacyIndexName),
      ).toBeUndefined();
    }

    for (const { name, isUnique } of targetIndexMetadatas) {
      const definition = await findPhysicalIndexDefinition(name);

      expect(definition).toContain('IS NOT NULL)');
      expect(definition?.includes('"deletedAt" IS NULL')).toBe(isUnique);
    }

    expect(await findTargetIndexMetadatas()).toEqual(
      targetIndexMetadatas.map((targetIndexMetadata) => ({
        ...targetIndexMetadata,
        id: expect.any(String),
      })),
    );
  });
});
