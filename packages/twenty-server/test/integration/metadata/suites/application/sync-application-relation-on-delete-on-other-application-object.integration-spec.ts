import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type FieldManifest, type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const APP_ID = uuidv4();
const ROLE_ID = uuidv4();
const BATCH_OBJECT_ID = uuidv4();
const ITEM_OBJECT_ID = uuidv4();
const BATCH_ITEMS_FIELD_ID = uuidv4();
const ITEM_BATCH_FIELD_ID = uuidv4();
const BATCH_PEOPLE_FIELD_ID = uuidv4();
const PERSON_BATCH_FIELD_ID = uuidv4();

const PERSON_OBJECT_ID = STANDARD_OBJECTS.person.universalIdentifier;
const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const buildPersonBatchField = ({
  onDelete,
  label,
  relationType,
}: {
  onDelete?: RelationOnDeleteAction;
  label: string;
  relationType: RelationType;
}): FieldManifest => ({
  universalIdentifier: PERSON_BATCH_FIELD_ID,
  type: FieldMetadataType.RELATION,
  name: 'onDeleteBatch',
  label,
  objectUniversalIdentifier: PERSON_OBJECT_ID,
  relationTargetFieldMetadataUniversalIdentifier: BATCH_PEOPLE_FIELD_ID,
  relationTargetObjectMetadataUniversalIdentifier: BATCH_OBJECT_ID,
  universalSettings: {
    relationType,
    onDelete,
    ...(relationType === RelationType.MANY_TO_ONE && {
      joinColumnName: 'onDeleteBatchId',
    }),
  },
});

const buildManifest = ({
  personOnDelete,
  personFieldLabel = 'Batch',
  personRelationType = RelationType.MANY_TO_ONE,
}: {
  personOnDelete?: RelationOnDeleteAction;
  personFieldLabel?: string;
  personRelationType?: RelationType;
} = {}): Manifest =>
  buildBaseManifest({
    appId: APP_ID,
    roleId: ROLE_ID,
    overrides: {
      objects: [
        buildDefaultObjectManifest({
          applicationUniversalIdentifier: APP_ID,
          universalIdentifier: BATCH_OBJECT_ID,
          nameSingular: 'onDeleteBatch',
          namePlural: 'onDeleteBatches',
          labelSingular: 'On Delete Batch',
          labelPlural: 'On Delete Batches',
          additionalFields: [
            {
              universalIdentifier: BATCH_ITEMS_FIELD_ID,
              type: FieldMetadataType.RELATION,
              name: 'items',
              label: 'Items',
              relationTargetFieldMetadataUniversalIdentifier:
                ITEM_BATCH_FIELD_ID,
              relationTargetObjectMetadataUniversalIdentifier: ITEM_OBJECT_ID,
              universalSettings: { relationType: RelationType.ONE_TO_MANY },
            },
            {
              universalIdentifier: BATCH_PEOPLE_FIELD_ID,
              type: FieldMetadataType.RELATION,
              name: 'people',
              label: 'People',
              relationTargetFieldMetadataUniversalIdentifier:
                PERSON_BATCH_FIELD_ID,
              relationTargetObjectMetadataUniversalIdentifier: PERSON_OBJECT_ID,
              universalSettings: { relationType: RelationType.ONE_TO_MANY },
            },
          ],
        }),
        buildDefaultObjectManifest({
          applicationUniversalIdentifier: APP_ID,
          universalIdentifier: ITEM_OBJECT_ID,
          nameSingular: 'onDeleteItem',
          namePlural: 'onDeleteItems',
          labelSingular: 'On Delete Item',
          labelPlural: 'On Delete Items',
          additionalFields: [
            {
              universalIdentifier: ITEM_BATCH_FIELD_ID,
              type: FieldMetadataType.RELATION,
              name: 'batch',
              label: 'Batch',
              relationTargetFieldMetadataUniversalIdentifier:
                BATCH_ITEMS_FIELD_ID,
              relationTargetObjectMetadataUniversalIdentifier: BATCH_OBJECT_ID,
              universalSettings: {
                relationType: RelationType.MANY_TO_ONE,
                joinColumnName: 'batchId',
              },
            },
          ],
        }),
      ],
      fields: [
        buildPersonBatchField({
          onDelete: personOnDelete,
          label: personFieldLabel,
          relationType: personRelationType,
        }),
      ],
    },
  });

const CASCADE_REFUSED_ERROR = expect.objectContaining({
  message:
    'A relation on an object owned by another application cannot cascade on delete, set onDelete to SET_NULL or RESTRICT',
});

const findFieldErrors = (
  errors: Awaited<ReturnType<typeof syncApplication>>['errors'],
): object[] =>
  (errors?.[0]?.extensions?.errors?.fieldMetadata ?? []).flatMap(
    (failedField: { errors: object[] }) => failedField.errors,
  );

const findPersonBatchForeignKey = async (): Promise<
  { name: string; definition: string } | undefined
> => {
  const [foreignKey] = await globalThis.testDataSource.query(
    `SELECT foreign_key.conname AS name, pg_get_constraintdef(foreign_key.oid) AS definition
      FROM pg_constraint foreign_key
      JOIN pg_attribute join_column
        ON join_column.attrelid = foreign_key.conrelid
        AND join_column.attnum = foreign_key.conkey[1]
      WHERE foreign_key.contype = 'f'
        AND foreign_key.conrelid = (quote_ident($1) || '.person')::regclass
        AND join_column.attname = 'onDeleteBatchId'`,
    [WORKSPACE_SCHEMA],
  );

  return foreignKey;
};

const makeInstalledPersonRelationCascade = async () => {
  const foreignKey = await findPersonBatchForeignKey();

  if (!isDefined(foreignKey)) {
    throw new Error('Person batch foreign key not found');
  }

  await globalThis.testDataSource.query(
    `ALTER TABLE "${WORKSPACE_SCHEMA}".person
      DROP CONSTRAINT "${foreignKey.name}",
      ADD CONSTRAINT "${foreignKey.name}" ${foreignKey.definition.replace('SET NULL', 'CASCADE')}`,
  );
  await globalThis.testDataSource.query(
    `UPDATE core."fieldMetadata" SET settings = settings - 'onDelete'
      WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [SEED_APPLE_WORKSPACE_ID, PERSON_BATCH_FIELD_ID],
  );
  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatFieldMetadataMaps']);
};

const createRecord = async ({
  objectMetadataSingularName,
  input,
}: {
  objectMetadataSingularName: string;
  input: object;
}): Promise<string> => {
  const { data, errors } = await createOneOperation({
    objectMetadataSingularName,
    input,
  });

  expect(errors).toBeUndefined();

  return data.createOneResponse.id;
};

const findRecords = async ({
  objectMetadataSingularName,
  objectMetadataPluralName,
  gqlFields,
  id,
}: {
  objectMetadataSingularName: string;
  objectMetadataPluralName: string;
  gqlFields: string;
  id: string;
}): Promise<object[]> => {
  const { body } = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName,
      objectMetadataPluralName,
      gqlFields,
      filter: { id: { eq: id } },
    }),
  );

  expect(body.errors).toBeUndefined();

  return body.data[objectMetadataPluralName].edges.map(
    ({ node }: { node: object }) => node,
  );
};

describe('Sync application with a relation on the object of another application', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_ID,
      name: 'Test Relation On Delete App',
      description: 'App for testing onDelete on relations to other objects',
      sourcePath: 'test-relation-on-delete',
    });
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
  }, 60000);

  it('refuses to install a cascading relation', async () => {
    const { errors } = await syncApplication({
      manifest: buildManifest({
        personOnDelete: RelationOnDeleteAction.CASCADE,
      }),
      expectToFail: true,
    });

    expect(findFieldErrors(errors)).toContainEqual(CASCADE_REFUSED_ERROR);
    expect(await findPersonBatchForeignKey()).toBeUndefined();
  }, 60000);

  it('keeps the linked person and deletes the linked own record when onDelete is omitted', async () => {
    const { errors } = await syncApplication({
      manifest: buildManifest(),
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const batchId = await createRecord({
      objectMetadataSingularName: 'onDeleteBatch',
      input: {},
    });
    const itemId = await createRecord({
      objectMetadataSingularName: 'onDeleteItem',
      input: { batchId },
    });
    const personId = await createRecord({
      objectMetadataSingularName: 'person',
      input: { onDeleteBatchId: batchId },
    });

    try {
      const { errors: destroyErrors } = await destroyOneOperation({
        objectMetadataSingularName: 'onDeleteBatch',
        recordId: batchId,
      });

      expect(destroyErrors).toBeUndefined();
      expect(
        await findRecords({
          objectMetadataSingularName: 'person',
          objectMetadataPluralName: 'people',
          gqlFields: 'id onDeleteBatchId',
          id: personId,
        }),
      ).toEqual([{ id: personId, onDeleteBatchId: null }]);
      expect(
        await findRecords({
          objectMetadataSingularName: 'onDeleteItem',
          objectMetadataPluralName: 'onDeleteItems',
          gqlFields: 'id',
          id: itemId,
        }),
      ).toEqual([]);
    } finally {
      await destroyOneOperation({
        objectMetadataSingularName: 'person',
        recordId: personId,
      });
    }
  }, 60000);

  it('refuses to switch an installed relation to a cascade', async () => {
    await syncApplication({ manifest: buildManifest(), expectToFail: false });

    const { errors } = await syncApplication({
      manifest: buildManifest({
        personOnDelete: RelationOnDeleteAction.CASCADE,
      }),
      expectToFail: true,
    });

    expect(findFieldErrors(errors)).toContainEqual(CASCADE_REFUSED_ERROR);
    expect((await findPersonBatchForeignKey())?.definition).toContain(
      'ON DELETE SET NULL',
    );
  }, 60000);

  it('rebuilds the foreign key when an installed cascade switches to one to many and back', async () => {
    await syncApplication({ manifest: buildManifest(), expectToFail: false });
    await makeInstalledPersonRelationCascade();

    const { errors: oneToManyErrors } = await syncApplication({
      manifest: buildManifest({
        personRelationType: RelationType.ONE_TO_MANY,
      }),
      expectToFail: false,
    });
    const oneToManyForeignKey = await findPersonBatchForeignKey();

    const { errors: manyToOneErrors } = await syncApplication({
      manifest: buildManifest(),
      expectToFail: false,
    });
    const manyToOneForeignKey = await findPersonBatchForeignKey();

    expect(oneToManyErrors).toBeUndefined();
    expect(oneToManyForeignKey?.definition).toContain('ON DELETE CASCADE');
    expect(manyToOneErrors).toBeUndefined();
    expect(manyToOneForeignKey?.definition).toContain('ON DELETE SET NULL');
  }, 60000);

  it('lets an app installed with a cascade relabel the field, then drops the cascade once onDelete is omitted', async () => {
    await syncApplication({ manifest: buildManifest(), expectToFail: false });
    await makeInstalledPersonRelationCascade();

    const { errors: relabelErrors } = await syncApplication({
      manifest: buildManifest({
        personOnDelete: RelationOnDeleteAction.CASCADE,
        personFieldLabel: 'Relabeled batch',
      }),
      expectToFail: false,
    });

    expect(relabelErrors).toBeUndefined();
    expect((await findPersonBatchForeignKey())?.definition).toContain(
      'ON DELETE CASCADE',
    );

    const { errors: omittedErrors } = await syncApplication({
      manifest: buildManifest(),
      expectToFail: false,
    });

    expect(omittedErrors).toBeUndefined();
    expect((await findPersonBatchForeignKey())?.definition).toContain(
      'ON DELETE SET NULL',
    );
  }, 60000);
});
