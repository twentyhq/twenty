import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type IndexParticipantHandlesCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797874971515-index-participant-handles.command';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-universal-identifier-in-universal-flat-entity-maps-or-throw.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { flatEntityDeletedCreatedUpdatedMatrixDispatcher } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/universal-flat-entity-deleted-created-updated-matrix-dispatcher.util';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);

describe('2-75 workspace command - index participant handles (integration)', () => {
  const runUpgrade = (dryRun = false) =>
    getAppProviderByClassName<IndexParticipantHandlesCommand>(
      'IndexParticipantHandlesCommand',
    ).runOnWorkspace({
      workspaceId,
      dataSource: global.testDataSource,
      options: { dryRun },
      index: 0,
      total: 1,
    });

  const readMetadata = async () => {
    const { flatIndexMaps } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(workspaceId, ['flatIndexMaps']);

    return [
      STANDARD_OBJECTS.messageParticipant,
      STANDARD_OBJECTS.calendarEventParticipant,
    ]
      .map(
        ({ indexes }) =>
          flatIndexMaps.byUniversalIdentifier[
            indexes.lowerHandleIndex.universalIdentifier
          ],
      )
      .filter(isDefined);
  };

  const readIndexes = () =>
    global.testDataSource.query(
      `SELECT i.indexrelid AS oid, t.relname AS "tableName", i.indisvalid AS valid,
              pg_get_expr(i.indexprs, i.indrelid) AS expression
       FROM pg_index i
       JOIN pg_class t ON t.oid = i.indrelid
       WHERE i.indrelid IN (to_regclass($1), to_regclass($2))
         AND i.indexprs IS NOT NULL
       ORDER BY t.relname`,
      [
        `${schema}."messageParticipant"`,
        `${schema}."calendarEventParticipant"`,
      ],
    );

  afterAll(async () => {
    await runUpgrade();
  });

  it('schedules no index actions when re-syncing unchanged participant tables', async () => {
    const { flatIndexMaps, featureFlagsMap } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(workspaceId, ['flatIndexMaps', 'featureFlagsMap']);
    const universalIdentifiers = [
      STANDARD_OBJECTS.messageParticipant,
      STANDARD_OBJECTS.calendarEventParticipant,
    ].flatMap(({ indexes }) =>
      Object.values(indexes).map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );
    const from =
      findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow({
        flatEntityMaps: flatIndexMaps,
        universalIdentifiers,
      });
    const { allFlatEntityMaps: standard } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: new Date().toISOString(),
        workspaceId,
        twentyStandardApplicationId: from[0].applicationId,
      });
    const to =
      findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow({
        flatEntityMaps: standard.flatIndexMaps,
        universalIdentifiers,
      });
    const changes = flatEntityDeletedCreatedUpdatedMatrixDispatcher({
      metadataName: 'index',
      from,
      to,
      buildOptions: {
        isSystemBuild: true,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        inferDeletionFromMissingEntities: true,
      },
      allUniversalFlatEntityMaps: createEmptyAllFlatEntityMaps(),
      metadataShareCacheDataMaps: { featureFlagsMap },
    });

    expect(changes.createdFlatEntityMaps.byUniversalIdentifier).toEqual({});
    expect(changes.updatedFlatEntityMaps.byUniversalIdentifier).toEqual({});
    expect(changes.deletedFlatEntityMaps.byUniversalIdentifier).toEqual({});
  });

  it('creates the same expression indexes on provisioning and upgrade, and repairs interrupted builds', async () => {
    const initialMetadata = await readMetadata();
    const initialIndexes = await readIndexes();

    expect(initialMetadata).toHaveLength(2);
    expect(initialIndexes).toEqual(
      ['calendarEventParticipant', 'messageParticipant'].map((tableName) =>
        expect.objectContaining({
          tableName,
          valid: true,
          expression: 'lower(handle)',
        }),
      ),
    );

    const result =
      await getAppProviderByClassName<WorkspaceMigrationValidateBuildAndRunService>(
        'WorkspaceMigrationValidateBuildAndRunService',
      ).validateBuildAndRunLegacyWorkspaceMigration({
        workspaceId,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        shouldDeferActions: false,
        isSystemBuild: true,
        allFlatEntityOperationByMetadataName: {
          index: {
            flatEntityToCreate: [],
            flatEntityToDelete: initialMetadata,
            flatEntityToUpdate: [],
          },
        },
      });

    expect(result.status).toBe('success');

    await runUpgrade(true);

    expect(await readIndexes()).toEqual([]);
    expect(await readMetadata()).toEqual([]);

    // A uniqueness violation leaves the same invalid index as an interrupted build.
    await expect(
      global.testDataSource.query(
        `CREATE UNIQUE INDEX CONCURRENTLY ${escapeIdentifier(initialMetadata[0].name)}
         ON ${schema}."messageParticipant" (LOWER(handle))`,
      ),
    ).rejects.toMatchObject({ code: '23505' });
    expect(await readIndexes()).toEqual([
      expect.objectContaining({ valid: false }),
    ]);

    await runUpgrade();

    const upgradedIndexes = await readIndexes();

    expect(
      await global.testDataSource.query(
        'SELECT attname FROM pg_stats WHERE schemaname = $1 AND tablename = $2',
        [schema, initialMetadata[0].name],
      ),
    ).toEqual([{ attname: 'lower' }]);

    expect(upgradedIndexes).toEqual(
      initialIndexes.map(
        ({
          tableName,
          expression,
        }: {
          tableName: string;
          expression: string;
        }) => expect.objectContaining({ tableName, expression, valid: true }),
      ),
    );
    expect(await readMetadata()).toEqual(
      initialMetadata.map(({ name }) =>
        expect.objectContaining({
          name,
          universalFlatIndexFieldMetadatas: [
            expect.objectContaining({ expression: 'LOWER' }),
          ],
        }),
      ),
    );

    await runUpgrade();

    expect(await readIndexes()).toEqual(upgradedIndexes);
  });
});
