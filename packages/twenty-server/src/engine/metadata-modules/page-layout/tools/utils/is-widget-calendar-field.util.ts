import {
  isFieldMetadataDateKind,
  isFieldMetadataSupportedInGroupBy,
} from 'twenty-shared/utils';

import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';

export const isWidgetCalendarField = (
  flatFieldMetadata: Pick<
    OrmFlatFieldMetadata,
    'isActive' | 'type' | 'name' | 'isSystem'
  >,
): boolean =>
  flatFieldMetadata.isActive &&
  isFieldMetadataDateKind(flatFieldMetadata.type) &&
  isFieldMetadataSupportedInGroupBy(flatFieldMetadata);
