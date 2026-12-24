import { canChangeRecordAvatar } from '@/command-menu-item/utils/canChangeRecordAvatar';
import { type ObjectRecordsPermissions } from 'twenty-shared/types';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const OBJECT_METADATA_ID = 'object-metadata-id';
const IMAGE_IDENTIFIER_FIELD_METADATA_ID = 'image-identifier-field-metadata-id';

const personJobTitleFieldMetadataItem = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('person'),
  fieldName: 'jobTitle',
});

const buildObjectMetadataItem = (
  imageIdentifierFieldType: FieldMetadataType,
) => ({
  id: OBJECT_METADATA_ID,
  isUIEditable: true,
  isRemote: false,
  imageIdentifierFieldMetadataId: IMAGE_IDENTIFIER_FIELD_METADATA_ID,
  fields: [
    {
      ...personJobTitleFieldMetadataItem,
      id: IMAGE_IDENTIFIER_FIELD_METADATA_ID,
      name: 'recordImage',
      type: imageIdentifierFieldType,
    },
  ],
});

const buildObjectPermissions = (
  overrides: Partial<ObjectRecordsPermissions> = {},
): ObjectRecordsPermissions => ({
  canCreateAllRecords: true,
  canReadAllRecords: true,
  canUpdateAllRecords: true,
  canSoftDeleteAllRecords: true,
  canDestroyAllRecords: true,
  unreadableFields: [],
  uneditableFields: [],
  ...overrides,
});

const baseParams = {
  objectMetadataItem: buildObjectMetadataItem(FieldMetadataType.AVATAR),
  objectPermissionsByObjectMetadataId: {
    [OBJECT_METADATA_ID]: buildObjectPermissions(),
  },
  isLayoutCustomizationModeEnabled: false,
};

describe('canChangeRecordAvatar', () => {
  it('returns true when the record image is a writable Avatar field', () => {
    expect(canChangeRecordAvatar(baseParams)).toBe(true);
  });

  it('returns false without an object', () => {
    expect(
      canChangeRecordAvatar({ ...baseParams, objectMetadataItem: undefined }),
    ).toBe(false);
  });

  it('returns false when the record image is not an Avatar field', () => {
    expect(
      canChangeRecordAvatar({
        ...baseParams,
        objectMetadataItem: buildObjectMetadataItem(FieldMetadataType.FILES),
      }),
    ).toBe(false);
  });

  it('returns false when the caller cannot update the object', () => {
    expect(
      canChangeRecordAvatar({
        ...baseParams,
        objectPermissionsByObjectMetadataId: {
          [OBJECT_METADATA_ID]: buildObjectPermissions({
            canUpdateAllRecords: false,
          }),
        },
      }),
    ).toBe(false);
  });

  it('returns false when the caller cannot edit the Avatar field', () => {
    expect(
      canChangeRecordAvatar({
        ...baseParams,
        objectPermissionsByObjectMetadataId: {
          [OBJECT_METADATA_ID]: buildObjectPermissions({
            uneditableFields: [IMAGE_IDENTIFIER_FIELD_METADATA_ID],
          }),
        },
      }),
    ).toBe(false);
  });
});
