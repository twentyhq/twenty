import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getMorphNameFromMorphFieldMetadataName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-morph-name-from-morph-field-metadata-name.util';

export type WorkflowObjectFieldKeys = {
  writableKeys: Set<string>;
  joinColumnNameByRelationName: Map<string, string>;
};

export const getWorkflowObjectFieldKeys = ({
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): WorkflowObjectFieldKeys => {
  const { fieldIdByName, fieldIdByJoinColumnName } =
    buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      flatObjectMetadata,
    );

  const writableKeys = new Set([
    ...Object.keys(fieldIdByName),
    ...Object.keys(fieldIdByJoinColumnName),
  ]);
  const joinColumnNameByRelationName = new Map<string, string>();

  for (const [joinColumnName, fieldMetadataId] of Object.entries(
    fieldIdByJoinColumnName,
  )) {
    const field = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(field)) {
      continue;
    }

    joinColumnNameByRelationName.set(field.name, joinColumnName);

    if (
      !isFlatFieldMetadataOfType(field, FieldMetadataType.MORPH_RELATION) ||
      isMorphRelationHead(field)
    ) {
      continue;
    }

    const targetFlatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: field.relationTargetObjectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (isDefined(targetFlatObjectMetadata)) {
      writableKeys.add(
        getMorphNameFromMorphFieldMetadataName({
          morphRelationFlatFieldMetadata: field,
          nameSingular: targetFlatObjectMetadata.nameSingular,
          namePlural: targetFlatObjectMetadata.namePlural,
        }),
      );
    }
  }

  return { writableKeys, joinColumnNameByRelationName };
};
