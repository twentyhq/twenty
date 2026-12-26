import { randomUUID } from 'node:crypto';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { setRecordPrivate } from 'test/integration/metadata/suites/private-record/utils/set-record-private.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';

const OBJECT_NAME = 'privateFormulaRecord';
const OBJECT_PLURAL = 'privateFormulaRecords';
const PUBLIC_RECORD_ID = randomUUID();
const PRIVATE_RECORD_ID = randomUUID();

type PrivateFormulaRecord = {
  id: string;
  constantFormula?: number;
  isCreatedByReader?: boolean;
};

describe('Query-time formula on an object with private records', () => {
  let objectMetadataId: string;

  const findRecords = async ({
    token,
    gqlFields = 'id constantFormula',
  }: {
    token: string;
    gqlFields?: string;
  }): Promise<PrivateFormulaRecord[]> => {
    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: OBJECT_NAME,
        objectMetadataPluralName: OBJECT_PLURAL,
        gqlFields,
      }),
      token,
    );

    expect(response.body.errors).toBeUndefined();

    return response.body.data[OBJECT_PLURAL].edges.map(
      ({ node }: { node: PrivateFormulaRecord }) => node,
    );
  };

  const findPublicRecordReadBy = async (token: string) =>
    (await findRecords({ token, gqlFields: 'id isCreatedByReader' })).find(
      ({ id }) => id === PUBLIC_RECORD_ID,
    );

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED,
      value: true,
      expectToFail: false,
    });

    objectMetadataId = (
      await createOneObjectMetadata({
        expectToFail: false,
        input: {
          nameSingular: OBJECT_NAME,
          namePlural: OBJECT_PLURAL,
          labelSingular: 'Private formula record',
          labelPlural: 'Private formula records',
          icon: 'IconLock',
          isLabelSyncedWithName: false,
        },
      })
    ).data.createOneObject.id;

    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'constantFormula',
        label: 'Constant formula',
        type: FieldMetadataType.NUMBER,
        objectMetadataId,
        isLabelSyncedWithName: false,
        formula: { expression: '1' },
      },
    });

    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'isCreatedByReader',
        label: 'Is created by reader',
        type: FieldMetadataType.BOOLEAN,
        objectMetadataId,
        isLabelSyncedWithName: false,
        formula: {
          expression:
            'createdBy.workspaceMemberId == $currentWorkspaceMember.id',
        },
      },
    });

    for (const id of [PUBLIC_RECORD_ID, PRIVATE_RECORD_ID]) {
      const created = await makeGraphqlApiRequest(
        createOneOperationFactory({
          objectMetadataSingularName: OBJECT_NAME,
          gqlFields: 'id constantFormula',
          data: { id },
        }),
      );

      expect(created.body.errors).toBeUndefined();
    }

    const privateRecord = await setRecordPrivate({
      objectMetadataId,
      recordId: PRIVATE_RECORD_ID,
      isPrivate: true,
    });

    expect(privateRecord.body.errors).toBeUndefined();
  });

  afterAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED,
      value: false,
      expectToFail: false,
    });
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

  it('should read the formula on every record its creator can see', async () => {
    expect(await findRecords({ token: APPLE_JANE_ADMIN_ACCESS_TOKEN })).toEqual(
      expect.arrayContaining([
        { id: PUBLIC_RECORD_ID, constantFormula: 1 },
        { id: PRIVATE_RECORD_ID, constantFormula: 1 },
      ]),
    );
  });

  it('should read the formula and keep hiding the private record from someone else', async () => {
    expect(
      await findRecords({ token: APPLE_JONY_MEMBER_ACCESS_TOKEN }),
    ).toEqual([{ id: PUBLIC_RECORD_ID, constantFormula: 1 }]);
  });

  it('should compute a formula reading the current workspace member for each reader', async () => {
    expect(await findPublicRecordReadBy(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toEqual(
      { id: PUBLIC_RECORD_ID, isCreatedByReader: true },
    );
    expect(
      await findPublicRecordReadBy(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toEqual({ id: PUBLIC_RECORD_ID, isCreatedByReader: false });
    expect(await findPublicRecordReadBy(API_KEY_ACCESS_TOKEN)).toEqual({
      id: PUBLIC_RECORD_ID,
      isCreatedByReader: false,
    });
  });
});
