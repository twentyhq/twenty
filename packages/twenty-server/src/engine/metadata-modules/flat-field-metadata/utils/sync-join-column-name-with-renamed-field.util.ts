import { type FromTo, RelationType } from 'twenty-shared/types';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';

export const syncJoinColumnNameWithRenamedField = ({
  fromFlatFieldMetadata,
  toFlatFieldMetadata,
}: FromTo<FlatFieldMetadata, 'flatFieldMetadata'>): FromTo<
  FlatFieldMetadata,
  'flatFieldMetadata'
> => {
  if (
    fromFlatFieldMetadata.name === toFlatFieldMetadata.name ||
    !isMorphOrRelationFlatFieldMetadata(toFlatFieldMetadata) ||
    toFlatFieldMetadata.settings?.relationType !== RelationType.MANY_TO_ONE
  ) {
    return { fromFlatFieldMetadata, toFlatFieldMetadata };
  }

  const joinColumnName = computeMorphOrRelationFieldJoinColumnName({
    name: toFlatFieldMetadata.name,
  });

  return {
    fromFlatFieldMetadata,
    toFlatFieldMetadata: {
      ...toFlatFieldMetadata,
      settings: { ...toFlatFieldMetadata.settings, joinColumnName },
      universalSettings: {
        ...toFlatFieldMetadata.universalSettings,
        joinColumnName,
      },
    } as FlatFieldMetadata,
  };
};
