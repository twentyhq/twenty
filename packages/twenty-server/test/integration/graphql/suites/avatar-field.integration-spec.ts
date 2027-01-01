import gql from 'graphql-tag';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { ONE_BY_ONE_TRANSPARENT_PNG } from 'test/integration/metadata/suites/file/utils/seed-workspace-logo.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { FieldMetadataType } from 'twenty-shared/types';

const OBJECT_NAME_SINGULAR = 'avatarTestObject';
const OBJECT_NAME_PLURAL = 'avatarTestObjects';

const RECORD_GQL_FIELDS = `
  id
  picture {
    iconName
    iconColor
    emoji
    backgroundColor
    files {
      fileId
      label
      extension
      url
    }
  }
`;

const EMPTY_PICTURE_FILTER = {
  and: [
    {
      or: [
        { picture: { iconName: { is: 'NULL' } } },
        { picture: { iconName: { ilike: '' } } },
      ],
    },
    {
      or: [
        { picture: { emoji: { is: 'NULL' } } },
        { picture: { emoji: { ilike: '' } } },
      ],
    },
    { picture: { files: { is: 'NULL' } } },
  ],
};

describe('Avatar field', () => {
  let objectMetadataId = '';
  let pictureFieldMetadataId = '';

  const uploadFile = async ({
    filename,
    content,
  }: {
    filename: string;
    content: Buffer;
  }): Promise<string> => {
    const uploadedFile = await uploadFileWithDirectUpload({
      filename,
      content,
      fileFolder: 'FilesField',
      fieldMetadataId: pictureFieldMetadataId,
    });

    return uploadedFile.id;
  };

  const createRecord = (picture: object) =>
    makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        gqlFields: RECORD_GQL_FIELDS,
        data: { picture },
      }),
    );

  const updateRecord = ({
    recordId,
    picture,
  }: {
    recordId: string;
    picture: object;
  }) =>
    makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        gqlFields: RECORD_GQL_FIELDS,
        recordId,
        data: { picture },
      }),
    );

  beforeAll(async () => {
    jest.useRealTimers();

    const {
      data: { createOneObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: OBJECT_NAME_SINGULAR,
        namePlural: OBJECT_NAME_PLURAL,
        labelSingular: 'Avatar Test Object',
        labelPlural: 'Avatar Test Objects',
        icon: 'IconUserCircle',
      },
    });

    objectMetadataId = createOneObject.id;

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'picture',
        label: 'Picture',
        type: FieldMetadataType.AVATAR,
        objectMetadataId,
      },
      gqlFields: 'id',
    });

    pictureFieldMetadataId = createOneField.id;
  });

  afterAll(async () => {
    jest.useFakeTimers();

    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({ input: { idToDelete: objectMetadataId } });
  });

  it('should hold one of an icon, an emoji or an image and keep its colors', async () => {
    const created = await createRecord({
      iconName: 'IconStar',
      iconColor: 'blue',
      backgroundColor: 'turquoise',
    });

    expect(created.body.errors).toBeUndefined();

    const recordId: string = created.body.data.createAvatarTestObject.id;

    expect(created.body.data.createAvatarTestObject.picture).toMatchObject({
      iconName: 'IconStar',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'turquoise',
    });

    const withEmoji = await updateRecord({
      recordId,
      picture: { emoji: '🚀' },
    });

    expect(withEmoji.body.errors).toBeUndefined();
    expect(withEmoji.body.data.updateAvatarTestObject.picture).toEqual({
      iconName: null,
      iconColor: 'blue',
      emoji: '🚀',
      backgroundColor: 'turquoise',
      files: null,
    });

    const fileId = await uploadFile({
      filename: 'picture.png',
      content: ONE_BY_ONE_TRANSPARENT_PNG,
    });

    const withImage = await updateRecord({
      recordId,
      picture: { files: [{ fileId, label: 'picture.png' }] },
    });

    expect(withImage.body.errors).toBeUndefined();
    expect(withImage.body.data.updateAvatarTestObject.picture).toEqual({
      iconName: null,
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'turquoise',
      files: [
        {
          fileId,
          label: 'picture.png',
          extension: '.png',
          url: expect.stringContaining(`/file/files-field/${fileId}`),
        },
      ],
    });

    const withIcon = await makeRestApiRequest({
      method: 'patch',
      path: `/${OBJECT_NAME_PLURAL}/${recordId}`,
      body: { picture: { iconName: 'IconBug' } },
    });

    expect(withIcon.status).toBe(200);
    expect(withIcon.body.data.updateAvatarTestObject.picture).toMatchObject({
      iconName: 'IconBug',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'turquoise',
      files: null,
    });
  });

  it('should take an image uploaded for an AI tool', async () => {
    const created = await createRecord({ backgroundColor: 'blue' });
    const recordId: string = created.body.data.createAvatarTestObject.id;
    const uploadedFile = await uploadFileWithDirectUpload({
      filename: 'picture.png',
      content: ONE_BY_ONE_TRANSPARENT_PNG,
      fileFolder: 'AgentChat',
    });

    const toolResult = await callMcpTool({
      toolName: 'update_record',
      toolArguments: {
        objectName: OBJECT_NAME_SINGULAR,
        id: recordId,
        data: {
          picture: {
            files: [{ fileId: uploadedFile.id, label: 'picture.png' }],
          },
        },
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(toolResult.isError).toBe(false);

    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        objectMetadataPluralName: OBJECT_NAME_PLURAL,
        gqlFields: RECORD_GQL_FIELDS,
        filter: { id: { eq: recordId } },
      }),
    );

    expect(response.body.errors).toBeUndefined();

    const { picture } = response.body.data.avatarTestObjects.edges[0].node;

    expect(picture).toMatchObject({
      backgroundColor: 'blue',
      files: [
        {
          label: 'picture.png',
          extension: '.png',
          url: expect.stringContaining('/file/files-field/'),
        },
      ],
    });
    expect(picture.files[0].fileId).not.toBe(uploadedFile.id);
  });

  it('should be accepted as the image identifier of its object', async () => {
    const { data, errors } = await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: {
          imageIdentifierFieldMetadataId: pictureFieldMetadataId,
        },
      },
      gqlFields: `
        id
        imageIdentifierFieldMetadataId
      `,
    });

    expect(errors).toBeUndefined();
    expect(data.updateOneObject.imageIdentifierFieldMetadataId).toBe(
      pictureFieldMetadataId,
    );
  });

  it('should match the empty filter once it holds no icon, emoji or image', async () => {
    const withEmoji = await createRecord({ emoji: '🚀' });
    const withRemovedIcon = await createRecord({ iconName: 'IconStar' });
    const withEmojiId: string = withEmoji.body.data.createAvatarTestObject.id;
    const withRemovedIconId: string =
      withRemovedIcon.body.data.createAvatarTestObject.id;

    await updateRecord({
      recordId: withRemovedIconId,
      picture: { iconName: null },
    });

    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        objectMetadataPluralName: OBJECT_NAME_PLURAL,
        gqlFields: 'id',
        filter: EMPTY_PICTURE_FILTER,
      }),
    );

    expect(response.body.errors).toBeUndefined();

    const emptyRecordIds = response.body.data.avatarTestObjects.edges.map(
      (edge: { node: { id: string } }) => edge.node.id,
    );

    expect(emptyRecordIds).toContain(withRemovedIconId);
    expect(emptyRecordIds).not.toContain(withEmojiId);

    const aggregateResponse = await makeGraphqlApiRequest({
      query: gql`
        query AvatarTestObjects($filter: AvatarTestObjectFilterInput) {
          avatarTestObjects(filter: $filter) {
            countEmptyPicture
            countNotEmptyPicture
          }
        }
      `,
      variables: { filter: { id: { in: [withRemovedIconId, withEmojiId] } } },
    });

    expect(aggregateResponse.body.errors).toBeUndefined();
    expect(aggregateResponse.body.data.avatarTestObjects).toEqual({
      countEmptyPicture: 1,
      countNotEmptyPicture: 1,
    });
  });

  it('should refuse a write that sets two kinds at once', async () => {
    const response = await createRecord({ iconName: 'IconStar', emoji: '🚀' });

    expect(response.body.errors[0].extensions.userFriendlyMessage).toBe(
      'An avatar holds only one of an icon, an emoji or an image.',
    );
  });

  it('should refuse a file that is not an image', async () => {
    const fileId = await uploadFile({
      filename: 'notes.txt',
      content: Buffer.from('fake text content'),
    });

    const response = await createRecord({
      files: [{ fileId, label: 'notes.txt' }],
    });

    expect(response.body.errors[0].extensions.userFriendlyMessage).toBe(
      'This field does not accept this type of file.',
    );
  });
});
