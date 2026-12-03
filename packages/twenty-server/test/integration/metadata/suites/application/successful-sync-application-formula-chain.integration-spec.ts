import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type ObjectManifest } from 'twenty-shared/application';
import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const NODE_OBJECT_ID = uuidv4();
const NAME_FIELD_ID = uuidv4();
const PARENT_FIELD_ID = uuidv4();
const CHILDREN_FIELD_ID = uuidv4();
const OWN_COUNT_FIELD_ID = uuidv4();
const ROLLUP_COUNT_FIELD_ID = uuidv4();
const DOUBLED_ROLLUP_FIELD_ID = uuidv4();

const ROLLUP_COUNT_EXPRESSION =
  'ownCount + coalesce(sum(children.ownCount), 0)';

const NODE_FIELDS: ObjectManifest['fields'] = [
  {
    universalIdentifier: NAME_FIELD_ID,
    type: FieldMetadataType.TEXT,
    name: 'name',
    label: 'Name',
  },
  {
    universalIdentifier: PARENT_FIELD_ID,
    type: FieldMetadataType.RELATION,
    name: 'parent',
    label: 'Parent',
    isNullable: true,
    relationTargetObjectMetadataUniversalIdentifier: NODE_OBJECT_ID,
    relationTargetFieldMetadataUniversalIdentifier: CHILDREN_FIELD_ID,
    universalSettings: {
      relationType: RelationType.MANY_TO_ONE,
      onDelete: RelationOnDeleteAction.SET_NULL,
      joinColumnName: 'parentId',
    },
  },
  {
    universalIdentifier: CHILDREN_FIELD_ID,
    type: FieldMetadataType.RELATION,
    name: 'children',
    label: 'Children',
    isNullable: true,
    relationTargetObjectMetadataUniversalIdentifier: NODE_OBJECT_ID,
    relationTargetFieldMetadataUniversalIdentifier: PARENT_FIELD_ID,
    universalSettings: { relationType: RelationType.ONE_TO_MANY },
  },
];

const buildFormulaField = ({
  universalIdentifier,
  name,
  expression,
}: {
  universalIdentifier: string;
  name: string;
  expression: string;
}): ObjectManifest['fields'][number] => ({
  universalIdentifier,
  type: FieldMetadataType.NUMBER,
  name,
  label: name,
  isNullable: true,
  formula: { expression, evaluation: 'STORED' },
});

const OWN_COUNT_FIELD = buildFormulaField({
  universalIdentifier: OWN_COUNT_FIELD_ID,
  name: 'ownCount',
  expression: 'count(children)',
});

const ROLLUP_COUNT_FIELD = buildFormulaField({
  universalIdentifier: ROLLUP_COUNT_FIELD_ID,
  name: 'rollupCount',
  expression: ROLLUP_COUNT_EXPRESSION,
});

const DOUBLED_ROLLUP_FIELD = buildFormulaField({
  universalIdentifier: DOUBLED_ROLLUP_FIELD_ID,
  name: 'doubledRollup',
  expression: 'rollupCount * 2 + count(children)',
});

const syncNodeFormulaFields = async (
  formulaFields: ObjectManifest['fields'],
) => {
  await syncApplication({
    expectToFail: false,
    manifest: buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        objects: [
          buildDefaultObjectManifest({
            applicationUniversalIdentifier: TEST_APP_ID,
            universalIdentifier: NODE_OBJECT_ID,
            nameSingular: 'formulaChainNode',
            namePlural: 'formulaChainNodes',
            labelSingular: 'Formula chain node',
            labelPlural: 'Formula chain nodes',
            icon: 'IconHierarchy2',
            labelIdentifierFieldMetadataUniversalIdentifier: NAME_FIELD_ID,
            additionalFields: [...NODE_FIELDS, ...formulaFields],
          }),
        ],
      },
    }),
  });
};

const findFormulaByFieldName = async (): Promise<
  Record<string, { tree?: unknown; evaluation?: string } | null>
> => {
  const rows: { name: string; formula: { evaluation?: string } | null }[] =
    await globalThis.testDataSource.query(
      `SELECT name, formula FROM core."fieldMetadata" WHERE "workspaceId" = $1 AND "universalIdentifier" = ANY($2)`,
      [
        SEED_APPLE_WORKSPACE_ID,
        [OWN_COUNT_FIELD_ID, ROLLUP_COUNT_FIELD_ID, DOUBLED_ROLLUP_FIELD_ID],
      ],
    );

  return Object.fromEntries(rows.map(({ name, formula }) => [name, formula]));
};

const STORED_FORMULA = { tree: expect.any(Object), evaluation: 'STORED' };

describe('Application manifest sync - formulas reading other formulas of the app', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Formula chain application',
      description: 'An application whose formulas read each other',
      sourcePath: 'test-sync-formula-chain',
    });
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('should store a formula reading another stored formula of the app', async () => {
    await syncNodeFormulaFields([ROLLUP_COUNT_FIELD, OWN_COUNT_FIELD]);

    expect(await findFormulaByFieldName()).toEqual({
      ownCount: STORED_FORMULA,
      rollupCount: STORED_FORMULA,
    });
  }, 120000);

  it('should repair a formula saved as text while adding a formula that reads it', async () => {
    await globalThis.testDataSource.query(
      `UPDATE core."fieldMetadata" SET formula = $1 WHERE "workspaceId" = $2 AND "universalIdentifier" = $3`,
      [
        JSON.stringify({ expression: ROLLUP_COUNT_EXPRESSION }),
        SEED_APPLE_WORKSPACE_ID,
        ROLLUP_COUNT_FIELD_ID,
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatFieldMetadataMaps',
    ]);

    await syncNodeFormulaFields([
      DOUBLED_ROLLUP_FIELD,
      ROLLUP_COUNT_FIELD,
      OWN_COUNT_FIELD,
    ]);

    expect(await findFormulaByFieldName()).toEqual({
      ownCount: STORED_FORMULA,
      rollupCount: STORED_FORMULA,
      doubledRollup: STORED_FORMULA,
    });
  }, 120000);
});
