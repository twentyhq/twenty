import { FieldMetadataType } from 'twenty-shared/types';
import { isFormulaFieldMetadata } from 'twenty-shared/utils';

import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';

export const isWidgetGroupByField = (
  flatFieldMetadata: Pick<
    OrmFlatFieldMetadata,
    'isActive' | 'type' | 'formula'
  >,
): boolean =>
  flatFieldMetadata.isActive &&
  flatFieldMetadata.type === FieldMetadataType.SELECT &&
  !isFormulaFieldMetadata(flatFieldMetadata);
