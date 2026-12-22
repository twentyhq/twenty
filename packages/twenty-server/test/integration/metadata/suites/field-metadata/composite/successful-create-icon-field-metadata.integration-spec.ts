import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { FieldMetadataType } from 'twenty-shared/types';

describe('Icon field metadata creation tests suite', () => {
  let createdObjectMetadataId: string;
  let createdIconFieldMetadataId: string;

  beforeAll(async () => {
    const { data } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'testIconObject',
        namePlural: 'testIconObjects',
        labelSingular: 'Test Icon Object',
        labelPlural: 'Test Icon Objects',
        icon: 'IconTestPipe',
        isLabelSyncedWithName: false,
      },
    });

    createdObjectMetadataId = data.createOneObject.id;
  });

  afterAll(async () => {
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: createdObjectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: createdObjectMetadataId },
    });
  });

  it('should give new records the default icon of the field', async () => {
    const defaultValue = {
      name: "'IconBug'",
      color: "'blue'",
      backgroundColor: null,
    };

    const { data } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        objectMetadataId: createdObjectMetadataId,
        type: FieldMetadataType.ICON,
        name: 'picture',
        label: 'Picture',
        isLabelSyncedWithName: false,
        defaultValue,
      },
      gqlFields: `
        id
        type
        defaultValue
      `,
    });

    expect(data.createOneField).toMatchObject({
      type: FieldMetadataType.ICON,
      defaultValue,
    });

    createdIconFieldMetadataId = data.createOneField.id;

    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'testIconObject',
        gqlFields: `
          id
          picture {
            name
            color
            backgroundColor
          }
        `,
        data: {},
      }),
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.createTestIconObject.picture).toEqual({
      name: 'IconBug',
      color: 'blue',
      backgroundColor: null,
    });
  });

  it('should be accepted as the image identifier of its object', async () => {
    const { data, errors } = await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: createdObjectMetadataId,
        updatePayload: {
          imageIdentifierFieldMetadataId: createdIconFieldMetadataId,
        },
      },
      gqlFields: `
        id
        imageIdentifierFieldMetadataId
      `,
    });

    expect(errors).toBeUndefined();
    expect(data.updateOneObject.imageIdentifierFieldMetadataId).toBe(
      createdIconFieldMetadataId,
    );
  });
});
