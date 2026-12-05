import { FieldMetadataType } from 'twenty-shared/types';
import { isMorphRelationHead } from 'twenty-shared/utils';

import { type FieldSelectionFlatFieldMetadata } from 'src/engine/api/common/common-select-fields/utils/build-field-selection.util';
import { isRelationTargetExcludedFromSelection } from 'src/engine/api/common/common-select-fields/utils/is-relation-target-excluded-from-selection.util';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';

export const getReadableRelationTargetFlatObjectMetadata = <
  TFlatObjectMetadata extends SyncableFlatEntity,
>({
  flatField,
  flatObjectMetadataMaps,
  unreadableFieldMetadataIds,
  readableObjectMetadataIds,
}: {
  flatField: FieldSelectionFlatFieldMetadata &
    Pick<OrmFlatFieldMetadata, 'relationTargetObjectMetadataId'>;
  flatObjectMetadataMaps: FlatEntityMaps<TFlatObjectMetadata>;
  unreadableFieldMetadataIds: ReadonlySet<string>;
  readableObjectMetadataIds: ReadonlySet<string>;
}): TFlatObjectMetadata | undefined => {
  if (
    (!isFlatFieldMetadataOfType(flatField, FieldMetadataType.RELATION) &&
      !isFlatFieldMetadataOfType(
        flatField,
        FieldMetadataType.MORPH_RELATION,
      )) ||
    unreadableFieldMetadataIds.has(flatField.id) ||
    isMorphRelationHead(flatField)
  ) {
    return undefined;
  }

  const relationTargetObjectMetadata =
    findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityMaps: flatObjectMetadataMaps,
      flatEntityId: flatField.relationTargetObjectMetadataId,
    });

  if (
    !readableObjectMetadataIds.has(relationTargetObjectMetadata.id) ||
    isRelationTargetExcludedFromSelection(relationTargetObjectMetadata)
  ) {
    return undefined;
  }

  return relationTargetObjectMetadata;
};
