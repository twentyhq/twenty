import { isNonEmptyString, isString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type RecordAvatarGlyph } from 'src/engine/core-modules/record-crud/types/record-avatar-glyph.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getEffectiveImageIdentifierFieldMetadataId } from 'src/engine/metadata-modules/object-metadata/utils/get-effective-image-identifier-field-metadata-id.util';

const toStringOrNull = (value: unknown): string | null =>
  isString(value) ? value : null;

export const getRecordAvatarGlyph = ({
  record,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  record: Record<string, unknown>;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): RecordAvatarGlyph | null => {
  const imageIdentifierFieldMetadataId =
    getEffectiveImageIdentifierFieldMetadataId(flatObjectMetadata);

  if (!isDefined(imageIdentifierFieldMetadataId)) {
    return null;
  }

  const imageIdentifierField = findFlatEntityByIdInFlatEntityMaps({
    flatEntityMaps: flatFieldMetadataMaps,
    flatEntityId: imageIdentifierFieldMetadataId,
  });

  if (imageIdentifierField?.type !== FieldMetadataType.AVATAR) {
    return null;
  }

  const avatarValue = record[imageIdentifierField.name];

  if (!isPlainObject(avatarValue)) {
    return null;
  }

  const hasImage =
    Array.isArray(avatarValue.files) && avatarValue.files.length > 0;

  if (hasImage) {
    return null;
  }

  if (
    !isNonEmptyString(avatarValue.iconName) &&
    !isNonEmptyString(avatarValue.emoji)
  ) {
    return null;
  }

  return {
    iconName: toStringOrNull(avatarValue.iconName),
    iconColor: toStringOrNull(avatarValue.iconColor),
    emoji: toStringOrNull(avatarValue.emoji),
    backgroundColor: toStringOrNull(avatarValue.backgroundColor),
  };
};
