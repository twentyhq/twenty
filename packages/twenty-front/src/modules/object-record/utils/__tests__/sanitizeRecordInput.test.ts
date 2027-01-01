import { sanitizeRecordInput } from '@/object-record/utils/sanitizeRecordInput';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');

const buildPersonObjectMetadataItemWithMarkField = (
  fieldType: FieldMetadataType,
) => ({
  ...personObjectMetadataItem,
  fields: [
    ...personObjectMetadataItem.fields,
    {
      ...getMockFieldMetadataItemOrThrow({
        objectMetadataItem: personObjectMetadataItem,
        fieldName: 'jobTitle',
      }),
      id: 'mark-field-metadata-id',
      name: 'mark',
      type: fieldType,
    },
  ],
});

describe('sanitizeRecordInput', () => {
  it.each([
    { fieldType: FieldMetadataType.AVATAR, typename: 'Avatar' },
    { fieldType: FieldMetadataType.ICON, typename: 'IconObject' },
  ])(
    'should send a $fieldType value read from the API as a plain input',
    ({ fieldType, typename }) => {
      expect(
        sanitizeRecordInput({
          objectMetadataItem:
            buildPersonObjectMetadataItemWithMarkField(fieldType),
          recordInput: {
            mark: {
              __typename: typename,
              iconName: null,
              iconColor: 'blue',
              emoji: null,
              backgroundColor: null,
              files: [
                {
                  __typename: 'FileObject',
                  fileId: 'file-id',
                  label: 'logo.png',
                  extension: 'png',
                  url: 'https://example.com/logo.png',
                },
              ],
            },
          },
        }),
      ).toEqual({
        mark: {
          iconName: null,
          iconColor: 'blue',
          emoji: null,
          backgroundColor: null,
          files: [{ fileId: 'file-id', label: 'logo.png' }],
        },
      });
    },
  );

  it('should keep an empty Icon value as null', () => {
    expect(
      sanitizeRecordInput({
        objectMetadataItem: buildPersonObjectMetadataItemWithMarkField(
          FieldMetadataType.ICON,
        ),
        recordInput: { mark: null },
      }),
    ).toEqual({ mark: null });
  });
});
