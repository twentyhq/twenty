import { getAvatarIcon } from '@/object-metadata/utils/getAvatarIcon';
import { FieldMetadataType } from 'twenty-shared/types';

const iconFieldMetadataItem = { name: 'icon', type: FieldMetadataType.ICON };

describe('getAvatarIcon', () => {
  it('returns the name and colors of an Icon image identifier', () => {
    expect(
      getAvatarIcon({
        record: {
          __typename: 'Pet',
          id: 'record-id',
          icon: { name: 'IconDog', color: 'blue', backgroundColor: 'sky' },
        },
        imageIdentifierFieldMetadataItem: iconFieldMetadataItem,
      }),
    ).toEqual({
      name: 'IconDog',
      color: 'blue',
      backgroundColor: 'sky',
    });
  });

  it('returns undefined when the icon has no name', () => {
    expect(
      getAvatarIcon({
        record: {
          __typename: 'Pet',
          id: 'record-id',
          icon: { name: null, color: 'blue', backgroundColor: null },
        },
        imageIdentifierFieldMetadataItem: iconFieldMetadataItem,
      }),
    ).toBeUndefined();
  });

  it('returns undefined when the image identifier is not an Icon field', () => {
    expect(
      getAvatarIcon({
        record: {
          __typename: 'Pet',
          id: 'record-id',
          website: { primaryLinkUrl: 'twenty.com' },
        },
        imageIdentifierFieldMetadataItem: {
          name: 'website',
          type: FieldMetadataType.LINKS,
        },
      }),
    ).toBeUndefined();
  });
});
