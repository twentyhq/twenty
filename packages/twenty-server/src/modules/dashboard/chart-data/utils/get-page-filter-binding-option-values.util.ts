import { FieldMetadataType } from 'twenty-shared/types';

import {
  type FlatFieldMetadataOptionMapsForOptions,
  resolveFlatFieldMetadataOptions,
} from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfTypes } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-types.util';

export const getPageFilterBindingOptionValues = ({
  filteredFlatFieldMetadata,
  flatFieldMetadataOptionMaps,
}: {
  filteredFlatFieldMetadata: FlatFieldMetadata;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMapsForOptions;
}): string[] | undefined => {
  if (
    !isFlatFieldMetadataOfTypes(filteredFlatFieldMetadata, [
      FieldMetadataType.SELECT,
      FieldMetadataType.MULTI_SELECT,
    ])
  ) {
    return undefined;
  }

  const options = resolveFlatFieldMetadataOptions({
    flatFieldMetadata: filteredFlatFieldMetadata,
    flatFieldMetadataOptionMaps,
  });

  return (options ?? []).map((option) => option.value);
};
