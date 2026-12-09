import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import {
  FieldMetadataException,
  FieldMetadataExceptionCode,
} from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { findFlatFieldMetadataByName } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-flat-field-metadata-by-name.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// Tools take a field by name or by id; the id wins when both are given
export const resolveFieldMetadataReferenceOrThrow = ({
  fieldMetadataId,
  fieldName,
  objectMetadataId,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  argumentName = 'fieldName',
}: {
  fieldMetadataId?: string | null;
  fieldName?: string | null;
  objectMetadataId: string;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  argumentName?: string;
}): string => {
  if (isDefined(fieldMetadataId)) {
    return fieldMetadataId;
  }

  if (!isNonEmptyString(fieldName)) {
    throw new FieldMetadataException(
      `Provide ${argumentName}, or the field's id.`,
      FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
    );
  }

  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectMetadataId,
    flatEntityMaps: flatObjectMetadataMaps,
  });

  const flatFieldMetadata = isDefined(flatObjectMetadata)
    ? findFlatFieldMetadataByName({
        fieldName,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      })
    : undefined;

  if (!isDefined(flatFieldMetadata)) {
    throw new FieldMetadataException(
      `Field "${fieldName}" not found on ${flatObjectMetadata?.nameSingular ?? 'this object'}. get_field_metadata lists its fields.`,
      FieldMetadataExceptionCode.FIELD_METADATA_NOT_FOUND,
    );
  }

  return flatFieldMetadata.id;
};
