import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// Column labels come from the exported object and the objects its selected relations reach, never further
export const findRecordExportApplicationIds = ({
  flatObjectMetadata,
  selectedFieldNames,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatObjectMetadata: FlatObjectMetadata;
  selectedFieldNames: string[];
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string[] => {
  const findFields = (objectMetadata: Pick<FlatObjectMetadata, 'fieldIds'>) =>
    findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: objectMetadata.fieldIds,
      flatEntityMaps: flatFieldMetadataMaps,
    });
  const objectFields = findFields(flatObjectMetadata);
  const selectedFieldNameSet = new Set(selectedFieldNames);
  const relatedObjectFields = objectFields
    .filter(({ name }) => selectedFieldNameSet.has(name))
    .flatMap(({ relationTargetObjectMetadataId }) => {
      const relatedObject = isDefined(relationTargetObjectMetadataId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: relationTargetObjectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })
        : undefined;

      return isDefined(relatedObject) ? findFields(relatedObject) : [];
    });

  return [
    ...new Set(
      [...objectFields, ...relatedObjectFields].map(
        ({ applicationId }) => applicationId,
      ),
    ),
  ];
};
