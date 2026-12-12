import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatSearchFieldMetadataMaps } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata-maps.type';
import {
  buildSearchVectorTargetField,
  computeSearchVectorAsExpressionFromSearchFieldMetadatas,
} from 'src/engine/metadata-modules/flat-search-field-metadata/utils/compute-search-vector-as-expression-from-search-field-metadatas.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { SEARCH_VECTOR_FIELD } from 'src/engine/metadata-modules/search-field-metadata/constants/search-vector-field.constants';

export const buildReadableSearchVectorExpression = ({
  flatObjectMetadata,
  flatFieldMetadataMaps,
  flatSearchFieldMetadataMaps,
  unreadableFieldMetadataIds,
}: {
  flatObjectMetadata: Pick<FlatObjectMetadata, 'id'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatSearchFieldMetadataMaps: FlatSearchFieldMetadataMaps;
  unreadableFieldMetadataIds: ReadonlySet<string>;
}): string | null => {
  const searchFields = Object.values(
    flatSearchFieldMetadataMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (searchFieldMetadata) =>
        searchFieldMetadata.objectMetadataId === flatObjectMetadata.id,
    )
    .flatMap((searchFieldMetadata) => {
      const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: searchFieldMetadata.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      return isDefined(flatFieldMetadata)
        ? [{ searchFieldMetadata, flatFieldMetadata }]
        : [];
    });

  const readableSearchFields = searchFields.filter(
    ({ flatFieldMetadata }) =>
      !unreadableFieldMetadataIds.has(flatFieldMetadata.id),
  );

  if (readableSearchFields.length === searchFields.length) {
    return `"${SEARCH_VECTOR_FIELD.name}"`;
  }

  if (readableSearchFields.length === 0) {
    return null;
  }

  return computeSearchVectorAsExpressionFromSearchFieldMetadatas(
    readableSearchFields.map(({ searchFieldMetadata, flatFieldMetadata }) =>
      buildSearchVectorTargetField({
        field: flatFieldMetadata,
        position: searchFieldMetadata.position,
        sortKey: searchFieldMetadata.universalIdentifier,
      }),
    ),
  );
};
