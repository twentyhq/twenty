import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isSearchableFieldType } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { type UniversalUpdateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';

export type SearchVectorLabelWeightBackfillOperation = {
  tableName: string;
  action: UniversalUpdateFieldAction;
};

export const buildSearchVectorLabelWeightBackfillOperations = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  flatSearchFieldMetadataMaps,
}: {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatSearchFieldMetadataMaps: FlatEntityMaps<FlatSearchFieldMetadata>;
}): SearchVectorLabelWeightBackfillOperation[] => {
  const operations = Object.values(
    flatSearchFieldMetadataMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .flatMap<SearchVectorLabelWeightBackfillOperation>(
      (flatSearchFieldMetadata) => {
        const flatObjectMetadata =
          flatObjectMetadataMaps.byUniversalIdentifier[
            flatSearchFieldMetadata.objectMetadataUniversalIdentifier
          ];
        const indexedFlatFieldMetadata =
          flatFieldMetadataMaps.byUniversalIdentifier[
            flatSearchFieldMetadata.fieldMetadataUniversalIdentifier
          ];
        const tsVectorFlatFieldMetadata =
          flatFieldMetadataMaps.byUniversalIdentifier[
            flatSearchFieldMetadata.tsVectorFieldMetadataUniversalIdentifier
          ];

        if (
          !isDefined(flatObjectMetadata) ||
          !flatObjectMetadata.isSearchable ||
          flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier !==
            flatSearchFieldMetadata.fieldMetadataUniversalIdentifier ||
          !isDefined(indexedFlatFieldMetadata) ||
          !isSearchableFieldType(indexedFlatFieldMetadata.type) ||
          tsVectorFlatFieldMetadata?.type !== FieldMetadataType.TS_VECTOR
        ) {
          return [];
        }

        return [
          {
            tableName: computeObjectTargetTable(flatObjectMetadata),
            action: {
              type: WORKSPACE_MIGRATION_ACTION_TYPE.update,
              metadataName: 'fieldMetadata',
              universalIdentifier:
                tsVectorFlatFieldMetadata.universalIdentifier,
              update: {},
              rebuildSearchVector: true,
            },
          },
        ];
      },
    );

  return [
    ...new Map(
      operations.map((operation) => [
        operation.action.universalIdentifier,
        operation,
      ]),
    ).values(),
  ];
};
