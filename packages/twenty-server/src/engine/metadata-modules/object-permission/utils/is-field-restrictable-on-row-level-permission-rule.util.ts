import { FieldMetadataType } from 'twenty-shared/types';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

// An unreadable column reads as null, which a required field cannot return
export const isFieldRestrictableOnRowLevelPermissionRule = (
  flatFieldMetadata: Pick<FlatFieldMetadata, 'isNullable' | 'type'>,
): boolean =>
  flatFieldMetadata.isNullable !== false &&
  flatFieldMetadata.type !== FieldMetadataType.MORPH_RELATION;
