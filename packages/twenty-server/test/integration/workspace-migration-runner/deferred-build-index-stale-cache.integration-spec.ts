import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

type IndexMetadataRow = {
  id: string;
  name: string;
  applicationId: string;
};

describe('deferred build_index operation (integration)', () => {
  let deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService;
  let flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService;
  let indexMetadata: IndexMetadataRow;

  const physicalIndexExists = async (): Promise<boolean> => {
    const [{ exists }] = await global.testDataSource.query(
      `SELECT to_regclass(format('%I.%I', $1::text, $2::text)) IS NOT NULL AS exists`,
      [SCHEMA, indexMetadata.name],
    );

    return exists;
  };

  beforeAll(async () => {
    deferredWorkspaceOperationRunnerService =
      getAppProviderByClassName<DeferredWorkspaceOperationRunnerService>(
        'DeferredWorkspaceOperationRunnerService',
      );
    flatEntityMapsCacheService =
      getAppProviderByClassName<WorkspaceManyOrAllFlatEntityMapsCacheService>(
        'WorkspaceManyOrAllFlatEntityMapsCacheService',
      );

    [indexMetadata] = await global.testDataSource.query(
      `SELECT indexMetadata.id, indexMetadata.name, indexMetadata."applicationId"
         FROM core."indexMetadata" indexMetadata
         JOIN core."objectMetadata" objectMetadata
           ON objectMetadata.id = indexMetadata."objectMetadataId"
         JOIN core."indexFieldMetadata" indexFieldMetadata
           ON indexFieldMetadata."indexMetadataId" = indexMetadata.id
         JOIN core."fieldMetadata" fieldMetadata
           ON fieldMetadata.id = indexFieldMetadata."fieldMetadataId"
        WHERE indexMetadata."workspaceId" = $1
          AND objectMetadata."nameSingular" = 'noteTarget'
          AND fieldMetadata.name = 'targetPerson'
          AND NOT indexMetadata."isUnique"
          AND indexMetadata."indexWhereClause" IS NULL`,
      [SEED_APPLE_WORKSPACE_ID],
    );
  });

  afterAll(async () => {
    await flatEntityMapsCacheService.invalidateFlatEntityMaps({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      flatMapsKeys: ['flatIndexMaps'],
    });
  });

  it('should build an index whose metadata is committed but not yet cached', async () => {
    expect(await physicalIndexExists()).toBe(true);

    const [{ indexMetadataJson }] = await global.testDataSource.query(
      `SELECT row_to_json(indexMetadata) AS "indexMetadataJson"
         FROM core."indexMetadata" indexMetadata WHERE id = $1`,
      [indexMetadata.id],
    );
    const indexFieldMetadataJsons: { indexFieldMetadataJson: unknown }[] =
      await global.testDataSource.query(
        `SELECT row_to_json(indexFieldMetadata) AS "indexFieldMetadataJson"
           FROM core."indexFieldMetadata" indexFieldMetadata
          WHERE "indexMetadataId" = $1`,
        [indexMetadata.id],
      );

    await global.testDataSource.query(
      `DROP INDEX "${SCHEMA}"."${indexMetadata.name}"`,
    );
    await global.testDataSource.query(
      `DELETE FROM core."indexMetadata" WHERE id = $1`,
      [indexMetadata.id],
    );

    // Same state as a job running between a migration's commit and its cache invalidation
    await flatEntityMapsCacheService.invalidateFlatEntityMaps({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      flatMapsKeys: ['flatIndexMaps'],
    });

    await global.testDataSource.query(
      `INSERT INTO core."indexMetadata"
       SELECT * FROM json_populate_record(NULL::core."indexMetadata", $1)`,
      [JSON.stringify(indexMetadataJson)],
    );

    for (const { indexFieldMetadataJson } of indexFieldMetadataJsons) {
      await global.testDataSource.query(
        `INSERT INTO core."indexFieldMetadata"
         SELECT * FROM json_populate_record(NULL::core."indexFieldMetadata", $1)`,
        [JSON.stringify(indexFieldMetadataJson)],
      );
    }

    await global.testDataSource.query(
      `INSERT INTO core."deferredWorkspaceOperation"
         ("workspaceId", "applicationUniversalIdentifier", name, payload, position)
       SELECT $1, application."universalIdentifier", 'build_index',
              jsonb_build_object('indexMetadataId', $2::text), 0
         FROM core.application application
        WHERE application.id = $3`,
      [SEED_APPLE_WORKSPACE_ID, indexMetadata.id, indexMetadata.applicationId],
    );

    await deferredWorkspaceOperationRunnerService.runPendingOperations(
      SEED_APPLE_WORKSPACE_ID,
    );

    expect(await physicalIndexExists()).toBe(true);

    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count FROM core."deferredWorkspaceOperation"
        WHERE "workspaceId" = $1 AND payload->>'indexMetadataId' = $2`,
      [SEED_APPLE_WORKSPACE_ID, indexMetadata.id],
    );

    expect(count).toBe(0);
  });
});
