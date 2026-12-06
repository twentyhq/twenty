import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// A thread reaches its record through the target's morph leg for that object; no leg means it cannot hold chats
// (standard objects other than person, company and opportunity, or no agentChatThreadTarget yet)
export const findAgentChatThreadTargetJoinColumnName = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  objectMetadataId,
}: Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
> & {
  objectMetadataId: string;
}): string | undefined => {
  const targetFlatObjectMetadata =
    findFlatEntityByUniversalIdentifier<FlatObjectMetadata>({
      flatEntityMaps: flatObjectMetadataMaps,
      universalIdentifier:
        STANDARD_OBJECTS.agentChatThreadTarget.universalIdentifier,
    });

  if (!isDefined(targetFlatObjectMetadata)) {
    return undefined;
  }

  const legFlatFieldMetadata = getFlatFieldsFromFlatObjectMetadata(
    targetFlatObjectMetadata,
    flatFieldMetadataMaps,
  ).find(
    (flatFieldMetadata) =>
      flatFieldMetadata.type === FieldMetadataType.MORPH_RELATION &&
      flatFieldMetadata.morphId ===
        STANDARD_OBJECTS.agentChatThreadTarget.morphIds.targetMorphId.morphId &&
      flatFieldMetadata.relationTargetObjectMetadataId === objectMetadataId,
  );

  return isDefined(legFlatFieldMetadata)
    ? computeMorphOrRelationFieldJoinColumnName({
        name: legFlatFieldMetadata.name,
      })
    : undefined;
};
