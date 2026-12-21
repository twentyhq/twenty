import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type LabelMatchOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/label-match-on-upsert.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';

// Companies only: a person, task or note sharing a name with another is usually a different record
const OBJECT_UNIVERSAL_IDENTIFIERS_MATCHED_BY_LABEL: string[] = [
  STANDARD_OBJECTS.company.universalIdentifier,
];

export const buildLabelMatchOnUpsert = ({
  flatObjectMetadata,
  flatFieldMetadataMaps,
  flatSearchFieldMetadataMaps,
}: {
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  flatSearchFieldMetadataMaps: FlatEntityMaps<FlatSearchFieldMetadata>;
}): LabelMatchOnUpsert | undefined => {
  if (
    !OBJECT_UNIVERSAL_IDENTIFIERS_MATCHED_BY_LABEL.includes(
      flatObjectMetadata.universalIdentifier,
    ) ||
    !isDefined(flatObjectMetadata.labelIdentifierFieldMetadataId)
  ) {
    return undefined;
  }

  const labelField = findFlatEntityByIdInFlatEntityMaps({
    flatEntityMaps: flatFieldMetadataMaps,
    flatEntityId: flatObjectMetadata.labelIdentifierFieldMetadataId,
  });

  if (labelField?.type !== FieldMetadataType.TEXT) {
    return undefined;
  }

  const labelSearchFieldMetadata = Object.values(
    flatSearchFieldMetadataMaps.byUniversalIdentifier,
  ).find(
    (flatSearchFieldMetadata) =>
      flatSearchFieldMetadata?.fieldMetadataId === labelField.id,
  );

  const searchVectorField = isDefined(labelSearchFieldMetadata)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityId: labelSearchFieldMetadata.tsVectorFieldMetadataId,
      })
    : undefined;

  return {
    labelFieldName: labelField.name,
    searchVectorFieldName:
      searchVectorField?.type === FieldMetadataType.TS_VECTOR
        ? searchVectorField.name
        : undefined,
    ambiguousLabels: [],
    repeatedLabels: [],
  };
};
