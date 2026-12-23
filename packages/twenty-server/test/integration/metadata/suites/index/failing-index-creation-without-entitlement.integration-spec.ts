import gql from 'graphql-tag';
import { getSeededBillingWorkspaceId } from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import { FieldMetadataType } from 'twenty-shared/types';

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { IndexMetadataExceptionCode } from 'src/engine/metadata-modules/index-metadata/index-field-metadata.exception';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Without billing the entitlement is always granted, so there is nothing to refuse
const describeWithBilling =
  process.env.IS_BILLING_ENABLED === 'true' ? describe : describe.skip;

describeWithBilling('Index creation without the entitlement', () => {
  let objectMetadataId: string;
  let existingIndexId: string;
  let unindexedFieldMetadataId: string;

  const createTextField = async (name: string): Promise<string> => {
    const { data } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name,
        label: name,
        type: FieldMetadataType.TEXT,
        objectMetadataId,
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });

    return data.createOneField.id;
  };

  const createIndex = async (fieldMetadataId: string) => {
    await waitForDeferredWorkspaceOperationsOrThrow();

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation CreateOneIndex($input: CreateOneIndexInput!) {
          createOneIndex(input: $input) {
            id
          }
        }
      `,
      variables: {
        input: { index: { objectMetadataId, fields: [{ fieldMetadataId }] } },
      },
    });

    await waitForDeferredWorkspaceOperationsOrThrow();

    return response.body;
  };

  const deleteIndex = async (id: string) => {
    const response = await makeMetadataApiRequest({
      query: gql`
        mutation DeleteOneIndex($input: DeleteOneIndexInput!) {
          deleteOneIndex(input: $input) {
            id
          }
        }
      `,
      variables: { input: { id } },
    });

    return response.body;
  };

  const findIndexes = async () => {
    const { objects } = await findManyObjectMetadata<{
      indexMetadataList: { id: string; isUnique: boolean }[];
    }>({
      expectToFail: false,
      input: {
        filter: { id: { eq: objectMetadataId } },
        paging: { first: 1 },
      },
      gqlFields: 'indexMetadataList { id isUnique }',
    });

    return objects[0].indexMetadataList;
  };

  const setCustomIndexesEntitlement = async (value: boolean) => {
    const workspaceId = await getSeededBillingWorkspaceId();

    await global.testDataSource.query(
      `UPDATE core."billingEntitlement" SET value = $3 WHERE "workspaceId" = $1 AND key = $2`,
      [workspaceId, BillingEntitlementKey.CUSTOM_INDEXES, value],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(workspaceId, ['billingEntitlements']);
  };

  beforeAll(async () => {
    const { data } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'entitlementGatedGadget',
        namePlural: 'entitlementGatedGadgets',
        labelSingular: 'Entitlement gated gadget',
        labelPlural: 'Entitlement gated gadgets',
        icon: 'IconTest',
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });

    objectMetadataId = data.createOneObject.id;

    const indexedFieldMetadataId = await createTextField('indexedText');

    unindexedFieldMetadataId = await createTextField('unindexedText');

    const createdWithEntitlement = await createIndex(indexedFieldMetadataId);

    expect(createdWithEntitlement.errors).toBeUndefined();
    existingIndexId = createdWithEntitlement.data.createOneIndex.id;

    await setCustomIndexesEntitlement(false);
  });

  afterAll(async () => {
    await setCustomIndexesEntitlement(true);

    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: objectMetadataId },
    });
  });

  it('should refuse a new index and create nothing', async () => {
    const indexesBeforeRefusal = await findIndexes();

    const refused = await createIndex(unindexedFieldMetadataId);

    expect(refused.errors?.[0]?.extensions).toMatchObject({
      code: 'FORBIDDEN',
      subCode: IndexMetadataExceptionCode.CUSTOM_INDEXES_NOT_ENTITLED,
    });
    expect(await findIndexes()).toEqual(indexesBeforeRefusal);
  });

  it('should still create the unique index of a unique field', async () => {
    const { errors } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'uniqueText',
        label: 'Unique text',
        type: FieldMetadataType.TEXT,
        objectMetadataId,
        isLabelSyncedWithName: false,
        isUnique: true,
      },
      gqlFields: 'id',
    });

    expect(errors).toBeUndefined();

    await waitForDeferredWorkspaceOperationsOrThrow();

    expect(
      (await findIndexes()).filter(({ isUnique }) => isUnique),
    ).toHaveLength(1);
  });

  it('should keep an existing index listed and deletable', async () => {
    expect((await findIndexes()).map(({ id }) => id)).toContain(
      existingIndexId,
    );

    const deleted = await deleteIndex(existingIndexId);

    expect(deleted.errors).toBeUndefined();
    expect((await findIndexes()).map(({ id }) => id)).not.toContain(
      existingIndexId,
    );
  });
});
