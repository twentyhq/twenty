import { getAvatarGlyph } from '@/object-metadata/utils/getAvatarGlyph';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { FieldMetadataType } from 'twenty-shared/types';

const avatarFieldMetadataItem = {
  name: 'mark',
  type: FieldMetadataType.AVATAR,
};

const buildRecord = (mark: Partial<FieldAvatarValue>) => ({
  __typename: 'Pet',
  id: 'record-id',
  mark: {
    iconName: null,
    iconColor: null,
    emoji: null,
    backgroundColor: null,
    files: [],
    ...mark,
  },
});

describe('getAvatarGlyph', () => {
  it('returns the icon and colors of an Avatar image identifier', () => {
    expect(
      getAvatarGlyph({
        record: buildRecord({
          iconName: 'IconDog',
          iconColor: 'blue',
          backgroundColor: 'sky',
        }),
        imageIdentifierFieldMetadataItem: avatarFieldMetadataItem,
      }),
    ).toEqual({
      iconName: 'IconDog',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'sky',
    });
  });

  it('returns the emoji of an Avatar image identifier', () => {
    expect(
      getAvatarGlyph({
        record: buildRecord({ emoji: '🌱' }),
        imageIdentifierFieldMetadataItem: avatarFieldMetadataItem,
      })?.emoji,
    ).toBe('🌱');
  });

  it('returns undefined when the avatar holds an image or nothing', () => {
    expect(
      getAvatarGlyph({
        record: buildRecord({
          files: [{ fileId: 'file-id', label: 'logo.png' }],
        }),
        imageIdentifierFieldMetadataItem: avatarFieldMetadataItem,
      }),
    ).toBeUndefined();
    expect(
      getAvatarGlyph({
        record: buildRecord({ backgroundColor: 'sky' }),
        imageIdentifierFieldMetadataItem: avatarFieldMetadataItem,
      }),
    ).toBeUndefined();
  });

  it('returns the glyph of an Icon image identifier', () => {
    expect(
      getAvatarGlyph({
        record: buildRecord({ iconName: 'IconDog', iconColor: 'blue' }),
        imageIdentifierFieldMetadataItem: {
          name: 'mark',
          type: FieldMetadataType.ICON,
        },
      }),
    ).toEqual({
      iconName: 'IconDog',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: null,
    });
  });

  it('returns undefined when the Icon image identifier is empty', () => {
    expect(
      getAvatarGlyph({
        record: { __typename: 'Pet', id: 'record-id', mark: null },
        imageIdentifierFieldMetadataItem: {
          name: 'mark',
          type: FieldMetadataType.ICON,
        },
      }),
    ).toBeUndefined();
  });

  it('returns undefined when the image identifier is not an Avatar field', () => {
    expect(
      getAvatarGlyph({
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
