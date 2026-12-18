import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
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
  const writableKeys = new Set<string>();
  const joinColumnNameByRelationName = new Map<string, string>();

  for (const field of getFlatFieldsFromFlatObjectMetadata(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  )) {
    writableKeys.add(field.name);

    if (
      isFlatFieldMetadataOfType(field, FieldMetadataType.RELATION) &&
      field.settings.relationType === RelationType.MANY_TO_ONE
    ) {
      const joinColumnName = computeMorphOrRelationFieldJoinColumnName({
        name: field.name,
      });

      writableKeys.add(joinColumnName);
      joinColumnNameByRelationName.set(field.name, joinColumnName);
      continue;
    }

    if (
      !isFlatFieldMetadataOfType(field, FieldMetadataType.MORPH_RELATION) ||
      field.settings.relationType !== RelationType.MANY_TO_ONE
    ) {
      continue;
    }

    writableKeys.add(
      computeMorphOrRelationFieldJoinColumnName({ name: field.name }),
    );

    if (isMorphRelationHead(field)) {
      continue;
    }

    const targetFlatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: field.relationTargetObjectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(targetFlatObjectMetadata)) {
      continue;
    }

    writableKeys.add(
      getMorphNameFromMorphFieldMetadataName({
        morphRelationFlatFieldMetadata: field,
        nameSingular: targetFlatObjectMetadata.nameSingular,
        namePlural: targetFlatObjectMetadata.namePlural,
      }),
    );
  }

  return { writableKeys, joinColumnNameByRelationName };
};
