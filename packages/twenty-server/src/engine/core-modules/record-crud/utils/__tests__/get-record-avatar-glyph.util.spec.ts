import { type AvatarMetadata, FieldMetadataType } from 'twenty-shared/types';

import { getRecordAvatarGlyph } from 'src/engine/core-modules/record-crud/utils/get-record-avatar-glyph.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const buildFieldMaps = (
  field: FlatFieldMetadata,
): FlatEntityMaps<FlatFieldMetadata> => ({
  byUniversalIdentifier: { [field.universalIdentifier]: field },
  universalIdentifierById: { [field.id]: field.universalIdentifier },
  universalIdentifiersByApplicationId: {},
});

const project = getFlatObjectMetadataMock({
  universalIdentifier: 'project-ui',
  id: 'project-id',
  nameSingular: 'project',
  imageIdentifierFieldMetadataId: 'mark-id',
});

const resolveAvatarGlyph = ({
  fieldType,
  mark,
}: {
  fieldType: FieldMetadataType;
  mark: Partial<AvatarMetadata>;
}) =>
  getRecordAvatarGlyph({
    record: { mark },
    flatObjectMetadata: project,
    flatFieldMetadataMaps: buildFieldMaps(
      getFlatFieldMetadataMock({
        universalIdentifier: 'mark-ui',
        objectMetadataId: 'project-id',
        id: 'mark-id',
        name: 'mark',
        type: fieldType,
      }),
    ),
  });

describe('getRecordAvatarGlyph', () => {
  it('returns the icon or the emoji of an AVATAR record image with its colours', () => {
    expect(
      resolveAvatarGlyph({
        fieldType: FieldMetadataType.AVATAR,
        mark: {
          iconName: 'IconRocket',
          iconColor: 'blue',
          emoji: null,
          backgroundColor: 'sky',
          files: null,
        },
      }),
    ).toEqual({
      iconName: 'IconRocket',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'sky',
    });
    expect(
      resolveAvatarGlyph({
        fieldType: FieldMetadataType.AVATAR,
        mark: { iconName: null, emoji: '🚀', files: [] },
      }),
    ).toEqual({
      iconName: null,
      iconColor: null,
      emoji: '🚀',
      backgroundColor: null,
    });
  });

  it('returns null when the avatar holds an image, holds nothing or the record image is not an AVATAR', () => {
    expect(
      resolveAvatarGlyph({
        fieldType: FieldMetadataType.AVATAR,
        mark: {
          iconName: null,
          emoji: null,
          backgroundColor: 'sky',
          files: [{ fileId: 'file-1', label: 'logo.png' }],
        },
      }),
    ).toBe(null);
    expect(
      resolveAvatarGlyph({
        fieldType: FieldMetadataType.AVATAR,
        mark: { iconName: null, emoji: null, backgroundColor: 'sky' },
      }),
    ).toBe(null);
    expect(
      resolveAvatarGlyph({
        fieldType: FieldMetadataType.LINKS,
        mark: { iconName: 'IconRocket' },
      }),
    ).toBe(null);
  });
});
